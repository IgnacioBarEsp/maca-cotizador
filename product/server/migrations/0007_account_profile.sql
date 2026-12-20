-- #562 · migración aditiva del perfil propio: añade bio y foto opcionales a accounts sin recrear la tabla ni tocar filas.
-- bio: texto de hasta 140 caracteres; photo: data URL JPEG canónica (data:image/jpeg;base64,...) 240x240 de hasta 30 KB; ambas admiten NULL.

ALTER TABLE accounts ADD COLUMN bio TEXT;
ALTER TABLE accounts ADD COLUMN photo TEXT;
