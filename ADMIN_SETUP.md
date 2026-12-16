# Configurar el acceso y el panel de fotos

El panel privado está disponible en `/admin`. Usa Supabase Auth y Storage; no necesita una clave `service_role` en la aplicación.

## Preparar el usuario administrador

1. En Supabase, abre **Authentication → Users → Add user**.
2. Crea `mamanicarlos887@gmail.com` con una contraseña segura y confirma el correo desde el Dashboard si Supabase lo solicita.
3. En **SQL Editor**, ejecuta primero `supabase-storage.sql`.
4. Después ejecuta `supabase-admin.sql`. Ese script autoriza al usuario a gestionar la galería.
5. Inicia sesión en `/admin`.

No agregues una contraseña, `service_role` ni otros secretos al repositorio o a variables `VITE_*`. Una cuenta nueva no obtiene permisos de administrador por defecto.

Las políticas permisivas de Storage se combinan entre sí. Antes de probar, revisa las políticas existentes para detectar reglas antiguas que también apliquen al bucket `galley`:

```sql
select policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects';
```

Elimina del Dashboard cualquier política antigua que permita acceso general a `galley`; de lo contrario podría saltarse las nuevas restricciones.

## Gestionar fotos y videos

- Los archivos nuevos se guardan en `galley/memories/approved/` y aparecen en la galería pública al cargarse.
- El panel permite revisar y eliminar fotos y videos; ya no hay aprobación previa.
- Los archivos que ya estaban en `galley/memories/` o `galley/memories/pending/` también se muestran en la galería.
- Los archivos rechazados anteriormente permanecen ocultos y se pueden eliminar desde el panel.

`supabase-storage.sql` configura el bucket como privado: el acceso se controla con las políticas de Storage y la galería usa URLs firmadas.

Vuelve a ejecutar `supabase-storage.sql` en el SQL Editor para actualizar las políticas de carga y lectura al nuevo flujo.
