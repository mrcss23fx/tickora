# Copias de seguridad de Tickora
- Cada día a las 03:41 (hora universal), la función `copia` guarda un archivo en el almacén privado `copias` de Supabase. Quedan los de 14 días.
- Dentro van las cuentas de las personas y todo lo suyo (operaciones, diario, objetivos, alertas, grupos). **No** van las fotos del almacén `media` ni las claves del servidor.
- **Nunca subas una copia a este repositorio**: es público y la copia lleva datos personales.
- Están dentro del mismo proyecto de Supabase: sirven si se borra o se estropea algo, no si se pierde el proyecto entero. Para eso, descarga una de vez en cuando (Supabase › Storage › copias) y guárdala en un sitio privado.

## Recuperar
1. Descarga el archivo del día.
2. `node copias/recuperar.js 2027-01-10.jsonl.gz > recuperar.sql` (con `--persona ID` solo lo de alguien; con `--tablas public.trades,public.docs` solo esas).
3. Pasa `recuperar.sql` a la base de datos. Solo añade lo que falta: lo que ya existe no se toca.
4. Borra los dos archivos de tu ordenador.

Prueba: `tests/copias.test.js` (con `COPIA_PG=postgres://…` a una base vacía, hace también el viaje completo).
