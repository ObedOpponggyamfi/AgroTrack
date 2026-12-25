from playwright.sync_api import sync_playwright
ridge=lambda y,c:'<path d="M-60 %d'%y+'q26-18 53 0t53 0 53 0 53 0 53 0 53 0 53 0 53 0 53 0 53 0 53 0 53 0V620H-60z" fill="%s"/>'%c
plant='<g transform="translate(256 372) scale({s})" stroke="#FFC627" stroke-width="1.8" stroke-linecap="round" fill="#FFC627"><path d="M0 0V-21M0-3C-7-5-8-12-8-15-3-13 0-9 0-5M0-6C7-8 8-15 8-18 3-16 0-12 0-8"/></g>'
bg='<rect width="512" height="512" fill="#5E4634"/>'+ridge(372,'#4C3728')+ridge(440,'#3D2B1F')
def svg(s,body): return f'<body style="margin:0"><svg width="100%" height="100vh" viewBox="0 0 512 512"><defs><clipPath id="c"><rect width="512" height="512" rx="{s}"/></clipPath></defs><g clip-path="url(#c)">{body}</g></svg>'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    full=bg+plant.format(s=13.5); fg=ridge(352,'#4C3728')+ridge(412,'#3D2B1F')+plant.format(s=9.4).replace('256 372','256 352')
    J=[('android/res/drawable-xxxhdpi/ic_fg',432,0,fg),('android/res/mipmap-xxxhdpi/ic_launcher',192,110,full),('android/res/mipmap-xhdpi/ic_launcher',96,110,full),('web/icon-192',192,110,full),('web/icon-512',512,110,full),('web/icon-maskable-512',512,0,bg.replace('q26','q26')+plant.format(s=10.5)),('web/apple-touch-icon',180,0,full)]
    for path,sz,r,body in J:
        pg=b.new_page(viewport={'width':sz,'height':sz}); pg.set_content(svg(r,body)); pg.screenshot(path=path+'.png',omit_background=True)
