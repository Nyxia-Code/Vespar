const {spawnSync}=require('node:child_process')
for(const bin of process.platform==='win32'?['python','python3']:['python3','python']){
  const result=spawnSync(bin,[require('node:path').join(__dirname,'package-release.py')],{stdio:'inherit'})
  if(result.error?.code==='ENOENT')continue
  process.exit(result.status??1)
}
throw Error('Python 3 is required')
