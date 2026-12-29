// Prints the cartoon scripts as JSON for narrate.py: node content-tools/cartoons/export-script.mjs > script.json
import { CARTOONS, VOICES } from "./script.mjs";

process.stdout.write(JSON.stringify({ voices: VOICES, cartoons: CARTOONS }, null, 1));
