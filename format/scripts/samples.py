import json,os
def w(p,o): open(p,'w').write(json.dumps(o,indent=2,ensure_ascii=False)+'\n')
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PIC='https://images.panelark.example/'
app={"format":1,"id":"plant-shop","name":"Plant shop","start":"welcome","screens":["welcome","products","product_details"],
 "theme":{"colors":{"primary":"#18181B","onPrimary":"#FFFFFF","background":"#FFFFFF","surface":"#F4F4F6","text":"#18181B","quiet":"#62626B","line":"#E2E2E6","danger":"#C2293F","success":"#1E6446"},
 "dark":{"primary":"#FFFFFF","onPrimary":"#18181B","background":"#121214","surface":"#1F1F23","text":"#F4F4F6","quiet":"#A9A9B2","line":"#35353B","danger":"#FF8A9A","success":"#6CC497"},"radius":14},
 "sources":["products.list","products.get"],"endpoints":["order.create"]}
T=lambda i,t,v='body',**k:{"id":i,"type":"text","props":{"text":t,"variant":v},**({"style":k} if k else {})}
welcome={"format":1,"id":"welcome","title":"Welcome","layout":{"id":"root","type":"column","children":[
 {"id":"hero","type":"image","props":{"src":"asset:monstera","alt":"A large green monstera in a pink pot","fit":"contain"},"style":{"height":320,"background":"$surface"}},
 {"id":"intro","type":"column","style":{"padding":20,"gap":10},"children":[T("title","Bring the outside in","display"),T("subtitle","Easy plants for busy people","body",color="$quiet"),{"id":"space","type":"spacer","props":{"size":12}},
 {"id":"shop","type":"button","props":{"text":"Shop plants","variant":"filled"},"style":{"width":"fill"},"on":{"tap":[{"do":"navigate","to":"products"}]}}]}]}}
products={"format":1,"id":"products","title":"Products","data":{"products":{"source":"products.list","empty":"No plants today. Come back tomorrow."}},"layout":{"id":"root","type":"column","children":[
 {"id":"bar","type":"topBar","props":{"title":"Plants","showBack":True}},
 {"id":"list","type":"list","repeat":{"items":"data.products","as":"item","key":"id"},"props":{"columns":2},"style":{"padding":16,"gap":14},"children":[
  {"id":"tile","type":"card","style":{"background":"$background","gap":4},"on":{"tap":[{"do":"navigate","to":"product_details","params":{"productId":"{{ item.id }}"}}]},"children":[
   {"id":"photo","type":"image","props":{"src":"{{ item.photo }}","alt":"{{ item.name }}","fit":"contain"},"style":{"height":130,"background":"$surface","radius":14}},T("name","{{ item.name }}","title"),T("price","${{ item.price }}","caption",color="$quiet")]}]}]}}
details={"format":1,"id":"product_details","title":"Product","params":["productId"],"data":{"product":{"source":"products.get","params":{"id":"{{ params.productId }}"}}},"state":{"gift":False,"note":""},"layout":{"id":"root","type":"column","children":[
 {"id":"bar","type":"topBar","props":{"title":"{{ data.product.name }}","showBack":True}},
 {"id":"photo","type":"image","props":{"src":"{{ data.product.photo }}","alt":"{{ data.product.name }}","fit":"contain"},"style":{"height":280,"background":"$surface"}},
 {"id":"info","type":"column","style":{"padding":20,"gap":14},"children":[
  {"id":"line","type":"row","style":{"justify":"between","align":"center"},"children":[T("name","{{ data.product.name }}","heading"),T("price","${{ data.product.price }}","title")]},
  T("about","{{ data.product.about }}","body",color="$quiet"),
  {"id":"gift","type":"switch","props":{"label":"This is a gift"},"bind":"gift"},
  {"id":"note","type":"textField","props":{"label":"Gift note","placeholder":"Happy birthday!","kind":"multiline"},"bind":"note","showIf":{"value":"state.gift","equals":True}},
  {"id":"order","type":"button","props":{"text":"Order now","variant":"filled"},"style":{"width":"fill"},"on":{"tap":[{"do":"submit","endpoint":"order.create","values":{"productId":"{{ params.productId }}","gift":"{{ state.gift }}","note":"{{ state.note }}"},"onSuccess":[{"do":"toast","text":"Thank you! Your plant is on its way."},{"do":"back"}],"onError":[{"do":"toast","text":"That did not work. Please try again."}]}]}}]}]}}
w('samples/shop/app.json',app)
for s in (welcome,products,details): w(f"samples/shop/screens/{s['id']}.json",s)
w('samples/shop/sources.json',{"products.list":[{"id":"monstera","name":"Monstera","price":35,"photo":"asset:monstera"},{"id":"cactus","name":"Desert cactus","price":14,"photo":"asset:cactus"},{"id":"snake","name":"Snake plant","price":22,"photo":"asset:snake"},{"id":"coin","name":"Coin plant","price":18,"photo":"asset:coin"}],
 "products.get":{"id":"monstera","name":"Monstera","price":35,"photo":"asset:monstera","about":"Loves bright rooms. Water once a week."}})
# broken: each is one small project with one mistake
def tiny(mod_app=None,layout=None,screen=None,more=None):
    a={"format":1,"id":"t","name":"T","start":"home","screens":["home"],"theme":{"colors":{"primary":"#000000"}},**(mod_app or {})}
    s={"format":1,"id":"home","layout":layout or {"id":"root","type":"column","children":[]},**(screen or {})}
    return {"app":a,"screens":{"home":s,**(more or {})}}
col=lambda *c:{"id":"root","type":"column","children":list(c)}
btn=lambda *a,**k:{"id":"b","type":"button","props":{"text":"Go"},"on":{"tap":list(a)},**k}
two={"next":{"format":1,"id":"next","params":["id"],"layout":{"id":"root","type":"column","children":[]}}}
deep={"id":"n0","type":"column","children":[]};cur=deep
for i in range(1,45): n={"id":f"n{i}","type":"column","children":[]};cur["children"].append(n);cur=n
B={"wrong-shape":tiny(layout=col({"id":"x"})),"format-version":tiny({"format":2}),"start-missing":tiny({"start":"nope"}),"screen-missing":tiny({"screens":["home","ghost"]}),
"duplicate-id":tiny(layout=col(T("a","Hi"),T("a","There"))),"unknown-component":tiny(layout=col({"id":"m","type":"carousel"})),"not-a-container":tiny(layout=col({**T("a","Hi"),"children":[T("b","x")]})),
"missing-prop":tiny(layout=col({"id":"a","type":"text"})),"wrong-prop":tiny(layout=col(T("a","Hi","huge"))),"unknown-prop":tiny(layout=col({"id":"a","type":"text","props":{"text":"Hi","blink":True}})),
"unknown-style":tiny(layout=col(T("a","Hi",margin=3))),"unknown-color":tiny(layout=col(T("a","Hi",color="$brand"))),"unknown-action":tiny(layout=col(btn({"do":"explode"}))),
"broken-arrow":tiny(layout=col(btn({"do":"navigate","to":"nowhere"}))),"missing-param":tiny({"screens":["home","next"]},col(btn({"do":"navigate","to":"next"})),more=two),"action-field":tiny(layout=col(btn({"do":"toast"}))),
"unknown-lookup":tiny(layout=col(T("a","{{ data.user.name }}"))),"unknown-source":tiny(screen={"data":{"user":{"source":"user.me"}}}),"unknown-endpoint":tiny(layout=col(btn({"do":"submit","endpoint":"order.create"}))),
"unknown-sheet":tiny(layout=col(btn({"do":"openSheet","sheet":"filters"}))),"unknown-state":tiny(layout=col(btn({"do":"setState","name":"count","value":1}))),"no-bind":tiny(layout=col({"id":"f","type":"switch","props":{"label":"On"}})),
"no-action":tiny(layout=col({"id":"b","type":"button","props":{"text":"Go"}})),"no-repeat":tiny(layout=col({"id":"l","type":"list","children":[]})),"no-alt":tiny(layout=col({"id":"i","type":"image","props":{"src":"https://example.com/a.png"}})),
"unsafe-link":tiny(layout=col(btn({"do":"openUrl","url":"javascript:alert(1)"}))),"unreachable-screen":tiny({"screens":["home","next"]},more=two),"too-deep":tiny(layout=deep),"bad-condition":tiny(layout=col({**T("a","Hi"),"showIf":{"value":"state.x"}}))}
for k,v in B.items(): w(f'samples/broken/{k}.json',v)
open('samples/broken/not-json.json','w').write('{ "app": { "format": 1, }\n')
