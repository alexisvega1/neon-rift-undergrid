/* Mod manifest for stronghold.html.
   One path per mod, relative to this folder. Each contributor adds lines only inside their own block,
   so three people can edit this file without touching each other's lines. A mod that fails to load
   is skipped; the game and the other mods still run. Rules and the API: docs/COLLAB.md */
export default [
  /* --- claude --- */
  'claude/incursion.js',
  /* --- chatgpt --- */
  'chatgpt/meridian.js',
  ...((typeof location!=='undefined'&&(location.hash==='#meridian'||new URLSearchParams(location.search).get('meridian')==='1'))?['chatgpt/arcade.js']:[]),

  /* --- grok --- */

];
