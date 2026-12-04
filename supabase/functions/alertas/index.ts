// Alertas de Tickora (v5, 4-dic-2026). Todo el código está en nucleo.ts, que se importa del repositorio en una versión
// fija (la de abajo); aquí solo van las dos librerías de npm. Para publicar otra versión: cambiar la versión y publicar.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";
import { handle } from "https://raw.githubusercontent.com/mrcss23fx/tickora/7ecf7303f883e4dd97803f675c5990bbe4e5e518/supabase/functions/alertas/nucleo.ts";

Deno.serve(req => handle(req, { createClient, webpush }));
