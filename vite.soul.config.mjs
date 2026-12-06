import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const root=fileURLToPath(new URL('./experiments/soul/',import.meta.url)),original=fileURLToPath(new URL('./audio.js',import.meta.url));
export default defineConfig({root,base:'./',publicDir:false,build:{outDir:fileURLToPath(new URL('./dist-soul/',import.meta.url)),emptyOutDir:true,target:'es2022'},plugins:[{name:'soul-original-audio',resolveId(id){if(id==='virtual:soul-audio')return '\0soul-audio'},load(id){if(id==='\0soul-audio'){// Only settings namespace and export bridge; original PCM, mixing, voice budget and cues untouched.
 return readFileSync(original,'utf8').replaceAll('rampage-audio-v1','soul-audio-v1').replaceAll('rampage-haptics-v1','soul-haptics-v1')+'\nexport {battleAudio,battleMusic};\n';}}}]});
