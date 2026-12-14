export default ({mode})=>mode==='demo'?{build:{assetsInlineLimit:1000000,rolldownOptions:{output:{codeSplitting:false}}}}:{}
