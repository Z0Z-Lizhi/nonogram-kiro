// node -r dev/shim.js dev/runsrc.js SRC : runs an unpacked golf source (binds f like the loader); env knobs read via process.env
f=require('fs');(0,eval)(f.readFileSync(process.argv[2])+'')
