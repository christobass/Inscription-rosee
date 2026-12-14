import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync('dist/'+f,'utf8')
writeFileSync('../Hermon-demo.html',read('index.html').replace(/<script .*?src="([^"]+)"><\/script>/,(_,f)=>'<script type="module">'+read(f)+'</script>').replace(/<link .*?href="([^"]+)">/,(_,f)=>'<style>'+read(f)+'</style>'))
