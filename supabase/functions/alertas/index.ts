// Alertas de Tickora (v5, 4-dic-2026). Todo el código está en nucleo.ts, que se importa del repositorio en una versión
// fija (la de abajo); aquí solo van las dos librerías de npm. Para publicar otra versión: cambiar la versión y publicar.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";
import { handle } from "https://raw.githubusercontent.com/mrcss23fx/tickora/79b25bfb3a4c75f25ef124a2f00d9f89b88b22a2/supabase/functions/alertas/nucleo.ts";

Deno.serve(req => handle(req, { createClient, webpush }));
