---
name: security-design
description: Controles de seguridad por diseño cuando el plan toca endpoints, auth, base de datos, archivos o integraciones externas.
---
# Seguridad por Diseño

1. **Autorización explícita:** Definí dónde se valida identidad y pertenencia (`tenant_id` / `owner_id`) antes de leer o mutar recursos.
2. **Superficie de entrada:** Identificá todo input externo y qué esquema estricto lo valida.
3. **Manejo de secretos:** Verificá que ningún token, clave o credencial quede en código, logs o prompts.
4. **Mínimo privilegio:** Limitá permisos de archivos, queries y herramientas solo a lo requerido por la tarea.
