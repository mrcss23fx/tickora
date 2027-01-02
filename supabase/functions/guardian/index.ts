// El guardián de Tickora. El código está en nucleo.ts, que al publicar se importa del repositorio en una versión fija.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";
import { handle } from "./nucleo.ts";

Deno.serve(req => handle(req, { createClient, webpush }));
