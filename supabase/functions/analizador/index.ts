// Analizador de mercados de Tickora. Todo el código está en servidor.ts (y en el motor de las alertas), que se importa del
// repositorio en una versión fija (la de abajo); aquí solo va supabase-js. Para publicar otra versión: cambiar la versión y publicar.
import { createClient } from "npm:@supabase/supabase-js@2";
import { handle } from "https://raw.githubusercontent.com/mrcss23fx/tickora/761162f0d57f50144d8bd45beafcc55ce921f6d3/supabase/functions/analizador/servidor.ts";

Deno.serve(req => handle(req, { createClient }));
