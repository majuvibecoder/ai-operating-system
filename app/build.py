s=open('app/src/app.js').read();lib=open('app/src/lib.js').read()
s=s.replace("async function bump(n){const st=stats(),d={...(st.days||{})};d[TODAY()]=Math.max(0,(d[TODAY()]||0)+n);await save('meta',{...st,id:'stats',days:d},true)}\n","")
s=s.replace('/*LIB*/',"const pname=p=>p?((p.parent&&proj(p.parent))?proj(p.parent).name+' › ':'')+p.name:'';\n"+lib+'\n'+open('app/src/editor.js').read())
h=open('app/src/head.html').read()+open('app/src/body.html').read()+'\n<script>\n'+s+'\n</script>\n</body>\n</html>\n'
open('app/index.html','w').write(h)
