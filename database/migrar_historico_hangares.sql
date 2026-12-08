-- Ejecutar en MySQL 8.0 con ambas bases en el mismo servidor.
-- Probar primero sobre una copia. Para verificar en el servidor sin importar datos,
-- ejecutar con @aplicar_hangares = 0 (valor por defecto).
-- Para importar, usar la misma sesion con @aplicar_hangares = 1.
-- Detener escrituras de ambas aplicaciones durante la importacion definitiva.
-- No usar mysql --force: una discrepancia debe detener la ejecucion.
USE remitos;

DELIMITER $$
DROP PROCEDURE IF EXISTS migrar_historico_hangares_v1$$
CREATE PROCEDURE migrar_historico_hangares_v1(IN aplicar BOOLEAN)
migracion: BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS migracion_autorizantes;
        RESIGNAL;
    END;

    DROP TEMPORARY TABLE IF EXISTS migracion_autorizantes;
    CREATE TEMPORARY TABLE migracion_autorizantes (
        id_historico INT PRIMARY KEY,
        id_remitos INT NULL,
        coincidencias INT NOT NULL
    ) ENGINE=InnoDB;

    INSERT INTO migracion_autorizantes (id_historico, id_remitos, coincidencias)
    SELECT autores.AutorizanteId, MIN(actual.Id), COUNT(actual.Id)
    FROM (
        SELECT AutorizanteId FROM remitoshng.notasentrada
        UNION
        SELECT AutorizanteId FROM remitoshng.notassalida
    ) autores
    LEFT JOIN remitoshng.usuarios anterior ON anterior.Id = autores.AutorizanteId
    LEFT JOIN usuarios actual
        ON CAST(LOWER(TRIM(CONVERT(actual.Legajo USING utf8mb4))) AS BINARY) =
           CAST(LOWER(TRIM(CONVERT(anterior.Legajo USING utf8mb4))) AS BINARY)
           AND TRIM(anterior.Legajo) <> ''
    GROUP BY autores.AutorizanteId;
    SELECT m.id_historico, anterior.Legajo, m.coincidencias,
           CASE WHEN m.coincidencias = 1 THEN m.id_remitos END AS id_remitos
    FROM migracion_autorizantes m
    LEFT JOIN remitoshng.usuarios anterior ON anterior.Id = m.id_historico
    ORDER BY m.id_historico;

    IF EXISTS (SELECT 1 FROM migracion_autorizantes WHERE coincidencias <> 1) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hay autorizantes sin un legajo unico en remitos. Revisar el resultado anterior.';
    END IF;

    IF EXISTS (SELECT 1 FROM roles WHERE (Id = 4 AND BINARY Nombre <> 'Hangares')
        OR (Nombre = 'Hangares' AND Id <> 4)) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El rol Hangares entra en conflicto con un rol existente. Revisar roles.';
    END IF;

    SELECT TABLE_NAME AS tabla_hangares_existente
    FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME IN ('hangares_remitos', 'hangares_items_remito', 'hangares_notasentrada', 'hangares_itemsentrada', 'hangares_notassalida', 'hangares_itemssalida', 'hangares_auditoria_remitos', 'hangares_auditoria_items_remito');

    IF NOT aplicar THEN
        DROP TEMPORARY TABLE migracion_autorizantes;
        LEAVE migracion;
    END IF;

    CREATE TABLE IF NOT EXISTS hangares_remitos LIKE remitoshng.remitos;
    CREATE TABLE IF NOT EXISTS hangares_items_remito LIKE remitoshng.items_remito;
    CREATE TABLE IF NOT EXISTS hangares_notasentrada LIKE remitoshng.notasentrada;
    CREATE TABLE IF NOT EXISTS hangares_itemsentrada LIKE remitoshng.itemsentrada;
    CREATE TABLE IF NOT EXISTS hangares_notassalida LIKE remitoshng.notassalida;
    CREATE TABLE IF NOT EXISTS hangares_itemssalida LIKE remitoshng.itemssalida;
    CREATE TABLE IF NOT EXISTS hangares_auditoria_remitos LIKE auditoria_remitos;
    CREATE TABLE IF NOT EXISTS hangares_auditoria_items_remito LIKE auditoria_items_remito;

    IF (SELECT COUNT(*) FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = DATABASE() AND ENGINE = 'InnoDB'
          AND TABLE_NAME IN ('hangares_remitos', 'hangares_items_remito', 'hangares_notasentrada', 'hangares_itemsentrada', 'hangares_notassalida', 'hangares_itemssalida', 'hangares_auditoria_remitos', 'hangares_auditoria_items_remito')) <> 8
        OR (SELECT COUNT(*) FROM information_schema.TABLES
            WHERE TABLE_SCHEMA = DATABASE() AND ENGINE = 'InnoDB'
              AND TABLE_NAME = 'roles') <> 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Las tablas destino y roles deben ser InnoDB.';
    END IF;

    -- Si existe un destino ocupado, no sobreescribir ni mezclar sus datos.
    IF EXISTS (SELECT 1 FROM hangares_remitos)
        OR EXISTS (SELECT 1 FROM hangares_items_remito)
        OR EXISTS (SELECT 1 FROM hangares_notasentrada)
        OR EXISTS (SELECT 1 FROM hangares_itemsentrada)
        OR EXISTS (SELECT 1 FROM hangares_notassalida)
        OR EXISTS (SELECT 1 FROM hangares_itemssalida)
        OR EXISTS (SELECT 1 FROM hangares_auditoria_remitos)
        OR EXISTS (SELECT 1 FROM hangares_auditoria_items_remito) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El destino Hangares ya contiene datos. No se importo ninguna fila.';
    END IF;

    -- CREATE TABLE LIKE no copia claves foraneas.
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hangares_items_remito'
          AND COLUMN_NAME = 'id_remito' AND REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = 'hangares_remitos' AND REFERENCED_COLUMN_NAME = 'id'
    ) THEN
        ALTER TABLE hangares_items_remito ADD CONSTRAINT fk_hangares_items_remito
            FOREIGN KEY (id_remito) REFERENCES hangares_remitos (id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hangares_itemsentrada'
          AND COLUMN_NAME = 'NotaEntradaId' AND REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = 'hangares_notasentrada' AND REFERENCED_COLUMN_NAME = 'Id'
    ) THEN
        ALTER TABLE hangares_itemsentrada ADD CONSTRAINT fk_hangares_itemsentrada
            FOREIGN KEY (NotaEntradaId) REFERENCES hangares_notasentrada (Id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hangares_itemssalida'
          AND COLUMN_NAME = 'NotaSalidaId' AND REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = 'hangares_notassalida' AND REFERENCED_COLUMN_NAME = 'Id'
    ) THEN
        ALTER TABLE hangares_itemssalida ADD CONSTRAINT fk_hangares_itemssalida
            FOREIGN KEY (NotaSalidaId) REFERENCES hangares_notassalida (Id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hangares_notasentrada'
          AND COLUMN_NAME = 'AutorizanteId' AND REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = 'usuarios' AND REFERENCED_COLUMN_NAME = 'Id'
    ) THEN
        ALTER TABLE hangares_notasentrada ADD CONSTRAINT fk_hangares_notasentrada
            FOREIGN KEY (AutorizanteId) REFERENCES usuarios (Id) ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'hangares_notassalida'
          AND COLUMN_NAME = 'AutorizanteId' AND REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = 'usuarios' AND REFERENCED_COLUMN_NAME = 'Id'
    ) THEN
        ALTER TABLE hangares_notassalida ADD CONSTRAINT fk_hangares_notassalida
            FOREIGN KEY (AutorizanteId) REFERENCES usuarios (Id) ON DELETE RESTRICT;
    END IF;

    START TRANSACTION;

    INSERT INTO roles (Id, Nombre)
    SELECT 4, 'Hangares'
    WHERE NOT EXISTS (SELECT 1 FROM roles WHERE Id = 4);

    INSERT INTO hangares_remitos (id, numero, fecha, destino)
    SELECT id, numero, fecha, destino FROM remitoshng.remitos;

    INSERT INTO hangares_items_remito (id, numero_item, descripcion, serial, usuario, cantidad, detalle, recibido_por, id_remito)
    SELECT id, numero_item, descripcion, serial, usuario, cantidad, detalle, recibido_por, id_remito FROM remitoshng.items_remito;

    INSERT INTO hangares_notasentrada (Id, Fecha, Recibido, Tecnico, RecibidoPor, AutorizanteId, DirigidaA)
    SELECT d.Id, d.Fecha, d.Recibido, d.Tecnico, d.RecibidoPor, m.id_remitos, d.DirigidaA
    FROM remitoshng.notasentrada d
    LEFT JOIN migracion_autorizantes m ON m.id_historico = d.AutorizanteId;

    INSERT INTO hangares_itemsentrada (Id, NotaEntradaId, Unidad, Equipo, Serial, Usuario, SD)
    SELECT Id, NotaEntradaId, Unidad, Equipo, Serial, Usuario, SD FROM remitoshng.itemsentrada;

    INSERT INTO hangares_notassalida (Id, Fecha, Recibido, Tecnico, RecibidoPor, AutorizanteId, DirigidaA)
    SELECT d.Id, d.Fecha, d.Recibido, d.Tecnico, d.RecibidoPor, m.id_remitos, d.DirigidaA
    FROM remitoshng.notassalida d
    LEFT JOIN migracion_autorizantes m ON m.id_historico = d.AutorizanteId;

    INSERT INTO hangares_itemssalida (Id, NotaSalidaId, Unidad, Equipo, Serial, Usuario, SD)
    SELECT Id, NotaSalidaId, Unidad, Equipo, Serial, Usuario, SD FROM remitoshng.itemssalida;

    IF (SELECT COUNT(*) FROM hangares_remitos) <> (SELECT COUNT(*) FROM remitoshng.remitos)
        OR (SELECT COUNT(*) FROM hangares_items_remito) <> (SELECT COUNT(*) FROM remitoshng.items_remito)
        OR (SELECT COUNT(*) FROM hangares_notasentrada) <> (SELECT COUNT(*) FROM remitoshng.notasentrada)
        OR (SELECT COUNT(*) FROM hangares_itemsentrada) <> (SELECT COUNT(*) FROM remitoshng.itemsentrada)
        OR (SELECT COUNT(*) FROM hangares_notassalida) <> (SELECT COUNT(*) FROM remitoshng.notassalida)
        OR (SELECT COUNT(*) FROM hangares_itemssalida) <> (SELECT COUNT(*) FROM remitoshng.itemssalida) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Los conteos no coinciden. Se revirtieron los registros importados.';
    END IF;
    COMMIT;

    SELECT 'remitos' AS tabla, (SELECT COUNT(*) FROM remitoshng.remitos) AS origen, (SELECT COUNT(*) FROM hangares_remitos) AS destino
    UNION ALL
    SELECT 'items_remito' AS tabla, (SELECT COUNT(*) FROM remitoshng.items_remito) AS origen, (SELECT COUNT(*) FROM hangares_items_remito) AS destino
    UNION ALL
    SELECT 'notasentrada' AS tabla, (SELECT COUNT(*) FROM remitoshng.notasentrada) AS origen, (SELECT COUNT(*) FROM hangares_notasentrada) AS destino
    UNION ALL
    SELECT 'itemsentrada' AS tabla, (SELECT COUNT(*) FROM remitoshng.itemsentrada) AS origen, (SELECT COUNT(*) FROM hangares_itemsentrada) AS destino
    UNION ALL
    SELECT 'notassalida' AS tabla, (SELECT COUNT(*) FROM remitoshng.notassalida) AS origen, (SELECT COUNT(*) FROM hangares_notassalida) AS destino
    UNION ALL
    SELECT 'itemssalida' AS tabla, (SELECT COUNT(*) FROM remitoshng.itemssalida) AS origen, (SELECT COUNT(*) FROM hangares_itemssalida) AS destino;
    DROP TEMPORARY TABLE migracion_autorizantes;
END$$

CALL migrar_historico_hangares_v1(COALESCE(@aplicar_hangares, 0))$$
DROP PROCEDURE migrar_historico_hangares_v1$$
DELIMITER ;
