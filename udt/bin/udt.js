#!/usr/bin/env node
'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),readline=require('readline');
const REG=require('../registry/components.json');
const AGENTS={'claude-code':'claude',codex:'codex','gemini-cli':'gemini',opencode:'opencode',cursor:'cursor',windsurf:'windsurf',cline:'cline',antigravity:'antigravity',kilo:'kilo'};
const STATE=path.join(os.homedir(),'.udt','state.json');
const load=()=>{try{return JSON.parse(fs.readFileSync(STATE,'utf8'))}catch{return {}}};
const save=s=>{fs.mkdirSync(path.dirname(STATE),{recursive:true});fs.writeFileSync(STATE,JSON.stringify(s,null,2))};
const args=process.argv.slice(2),cmd=args.shift()||'help';
const has=n=>args.includes('--'+n),value=n=>{const i=args.indexOf('--'+n);return i>=0?args[i+1]||null:null};
const die=m=>{console.error('udt: '+m);process.exit(1)};
const cats=()=>[...new Set(REG.map(x=>x.cat))];
const run=c=>{console.log('  $ '+c);return cp.spawnSync(c,{shell:true,stdio:'inherit'}).status===0};
const found=b=>cp.spawnSync(process.platform==='win32'?'where':'which',[b],{stdio:'ignore'}).status===0;
function agents(){const a=value('agent');if(a){const list=a.split(',');const bad=list.filter(x=>!AGENTS[x]);if(bad.length)die('Unknown agent: '+bad.join(', '));return list}const list=Object.keys(AGENTS).filter(x=>found(AGENTS[x]));if(!list.length)die('No supported agent found. Use --agent <name>.');return list}
function pick(){if(has('all'))return REG;const only=value('only');if(only){const ids=only.split(','),bad=ids.filter(id=>!REG.some(x=>x.id===id));if(bad.length)die('Unknown component: '+bad.join(', '));return REG.filter(x=>ids.includes(x.id))}const cat=value('category');if(cat){const list=REG.filter(x=>x.cat===cat);if(!list.length)die('Unknown category. Choose: '+cats().join(', '));return list}die('Choose --all, --category <name> or --only <id,id>.')}
function install(c,a){if(c.type==='skill')return 'npx -y skills add '+c.repo+(c.skill?' --skill '+c.skill:'')+' -a '+a+' -y';if(c.type==='plugin')return c.only.includes(a)?c.cmd:null;if(c.type==='mcp')return ({'claude-code':'claude mcp add '+c.id+' -- '+c.run,codex:'codex mcp add '+c.id+' -- '+c.run,'gemini-cli':'gemini mcp add '+c.id+' '+c.run})[a]||null;return null}
function remove(c,a){if(c.type==='skill')return 'npx -y skills remove '+(c.skill||c.repo.split('/')[1])+' -a '+a+' -y';if(c.type==='plugin')return c.only.includes(a)?c.cmd.replace(' install ',' uninstall '):null;if(c.type==='mcp')return ['claude-code','codex','gemini-cli'].includes(a)?AGENTS[a]+' mcp remove '+c.id:null;return null}
function ask(q){return new Promise(resolve=>{const rl=readline.createInterface({input:process.stdin,output:process.stdout});rl.question(q,x=>{rl.close();resolve(/^y/i.test(x))})})}
async function main(){
 if(cmd==='list'){for(const cat of cats()){console.log('\n'+cat);for(const c of REG.filter(x=>x.cat===cat))console.log('  '+c.id.padEnd(24)+c.type.padEnd(8)+c.name)}return}
 if(cmd==='status'){const s=load(),ids=Object.keys(s);if(!ids.length)return console.log('Nothing installed through UDT yet.');for(const id of ids)console.log(id.padEnd(24)+Object.keys(s[id]).join(', '));return}
 if(cmd==='rules'){const block='<!-- udt:start -->\nBefore building UI from scratch, search Aceternity UI (ui.aceternity.com), Skiper UI (skiper-ui.com), shadcn/ui (ui.shadcn.com), and 21st.dev for an existing component. Adapt what you find instead of inventing a new one.\n<!-- udt:end -->';const re=/<!-- udt:start -->[\s\S]*?<!-- udt:end -->/;for(const file of ['AGENTS.md','CLAUDE.md']){let t=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';t=re.test(t)?t.replace(re,block):(t?t.trimEnd()+'\n\n':'')+block+'\n';fs.writeFileSync(file,t);console.log('Updated '+file)}return}
 if(!['install','remove','update'].includes(cmd))return console.log('UDT 0.1.0\n\n  udt install --all | --category <name> | --only <id,id> [--agent a,b] [--dry-run] [--yes]\n  udt update\n  udt remove --only <id,id> [--agent a,b]\n  udt status\n  udt list\n  udt rules\n\nCategories: '+cats().join(', ')+'\nAgents: '+Object.keys(AGENTS).join(', '));
 const dry=has('dry-run'),state=load(),selectedAgents=agents(),removing=cmd==='remove';const list=cmd==='update'?REG.filter(c=>Object.keys(state).includes(c.id)):pick();if(cmd==='update'&&!list.length)die('Nothing to update.');
 console.log('\nUDT '+cmd+': '+list.length+' component(s) for '+selectedAgents.join(', ')+'\n');
 for(const c of list)console.log('- '+c.name+' ('+c.type+') from '+(c.repo?'github.com/'+c.repo:c.src||'manual')+(c.key?' [needs your own key]':'')+(c.bg?' [runs in background]':'')+(c.note?'\n  '+c.note:''));
 const jobs=[],manual=[];for(const c of list)for(const a of selectedAgents){const command=(removing?remove:install)(c,a);command?jobs.push({c,a,command}):manual.push({c,a})}
 if(dry){console.log('\nDry run. Commands that would run:\n');jobs.forEach(j=>console.log('  '+j.command));return}
 if(!has('yes')&&!(await ask('\nRun '+jobs.length+' command(s) on this machine? (y/N) ')))return console.log('Cancelled.');
 const failed=[];for(const j of jobs){console.log('\n'+j.c.name+' -> '+j.a);if(!run(j.command)){failed.push(j);continue}if(removing){if(state[j.c.id]){delete state[j.c.id][j.a];if(!Object.keys(state[j.c.id]).length)delete state[j.c.id]}}else(state[j.c.id]=state[j.c.id]||{})[j.a]=new Date().toISOString()}
 save(state);if(failed.length){console.log('\nFailed:');failed.forEach(j=>console.log('  '+j.c.id+' ('+j.a+')'))}
 if(manual.length&&!removing){console.log('\nInstall these manually using their official documentation:');for(const {c,a} of manual)console.log('- '+c.name+' for '+a+': https://'+(c.repo?'github.com/'+c.repo:c.src))}
}
main().catch(e=>die(e.message));
