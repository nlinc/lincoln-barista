// Original vector artwork. Coordinates are in a 760 × 424 studio, lit from the upper left.
const svg = (parent, tag, attrs = {}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
};

export const createCounterScene = (host, machineId, bean) => {
    if (!document.createElementNS) return () => {};
    const bianca = machineId === 'bianca';
    const scene = svg(host, 'svg', { viewBox: '0 0 760 424', 'aria-hidden': true, class: 'studio' });
    const defs = svg(scene, 'defs');
    const gradient = (id, colors, direction = 'x') => {
        const radial = direction === 'r';
        const g = svg(defs, radial ? 'radialGradient' : 'linearGradient', {
            id: 'studio-' + id, ...(direction === 'y' ? { x2: 0, y2: 1 } : direction === 'd' ? { x2: 1, y2: 0.55 } : {})
        });
        const stops = colors.split(' ');
        stops.forEach((color, i) => svg(g, 'stop', { offset: i / (stops.length - 1), 'stop-color': '#' + color }));
        return 'url(#studio-' + id + ')';
    };
    const chrome = gradient('chrome', '202526 9a9690 fdfaf1 b6c0c0 738087 333d41 596165 c7beb1 fffcf4 756e66 292a29');
    const rim = gradient('rim', '23231e fffef6 c7c8c2 768181 414448 171719 85807a', 'y');
    const satin = gradient('satin', '807d73 f3eee5 c9c8c1 a5a9a9 697175 878d8e e4daca 918b87', 'd');
    const shadow = gradient('shadow', '080706ed 0b0908a0 10090500', 'r');
    const black = gradient('black', '101214 404648 262b2e 131618 070709 202123');
    const wood = gradient('wood', '2f170a 99512e e79151 9f5734 783a1c 4d2616 27130c', 'y');
    const glass = gradient('glass', 'eefbff90 627c8655 ffffff94 eaffff20 83959542 ffffff07 bbbcbe70 ffffeeaa 33333380');
    const gold = gradient('gold', '663418 d19c58 ffe0a2 ba7935 6a3919');
    const rect = (x,y,width,height,fill,rx=0,attrs={}) => svg(scene,'rect',{ x,y,width,height,rx,fill,...attrs });
    const oval = (cx,cy,rx,ry,fill,attrs={}) => svg(scene,'ellipse',{ cx,cy,rx,ry,fill,...attrs });
    const path = (d,fill,stroke='none',width=1,attrs={}) => svg(scene,'path',{ d,fill,stroke,'stroke-width':width,...attrs });
    const label = (x,y,text,size,fill='#fff',attrs={}) => {
        const node = svg(scene,'text',{ x,y,fill,'text-anchor':'middle','font-size':size,'font-family':'monospace',...attrs });
        node.textContent = text;
        return node;
    };
    const ticks = (parent,x,y,r,n,color) => {
        for (let i=0; i<n; i++) svg(parent,'path',{ d:`M${x} ${y-r}v${i%5 ? 4 : 8}`, stroke:color,
            'stroke-width':i%5 ? 1 : 2, transform:`rotate(${360*i/n} ${x} ${y})` });
    };
    const gauge = (x,y,r) => {
        oval(x,y+3,r+2,r+2,'#151719');
        oval(x,y,r+2,r+2,rim);
        oval(x,y,r-2,r-2,'#242929');
        oval(x,y,r-4,r-4,'#eee8d5');
        ticks(scene,x,y,r-5,30,'#343430');
        oval(x,y,2,2,'#553f33');
        // No needle. The app doesn't record a pressure series.
    };
    const beanShape = (x,y,angle,scale=1) => {
        const transform = `translate(${x} ${y}) rotate(${angle}) scale(${scale})`;
        oval(0,1,12,7,'#180d08',{transform});
        oval(0,0,11,6,wood,{transform});
        path('M-10 0Q-5 -3 0 0T10 0','none','#311709',2,{transform});
    };
    rect(0,0,760,424,gradient('wall','172221 47635b 193333 0f2323 071616','d'));
    rect(-330,-200,1000,650,gradient('light','ffdb9b75 ffdb9b00','r'));
    const ribs = gradient('ribs','020a0c66 08101411 ffffff0f 050c0b44');
    for (let x=0; x<760; x+=19) rect(x,0,19,347,ribs);
    path('M0 0H340L53 330H0Z','#fee6ba10');
    rect(0,320,760,104,gradient('oak','321f15 855337 c58958 824929 301b13','d'));
    for (let i=0; i<90; i++) rect(i*137%760,320+i*13%104,40+i%6*44,0.8,i%2 ? '#230f0b40' : '#e3c19b2a');
    oval(378,370,395,49,shadow);
    oval(380,382,253,29,shadow);
    // Reservoir, warming rack, turned feet and tray.
    for (const x of [230,480]) {
        rect(x,355,50,29,bianca ? wood : black,9);
        rect(x,381,50,4,'#120f0e',2);
    }
    rect(218,42,308,304,chrome,12);
    rect(231,58,282,278,gradient('back','282a29 686863 272e30 0d1416 5b6464 453f37','d'),5);
    rect(234,175,276,162,gradient('shade','040608ec 05070766 08090717','y'));
    for (const x of [234,506]) rect(x,24,6,25,chrome,3);
    rect(231,22,284,9,rim,4);
    rect(215,39,314,14,rim,4);
    rect(205,332,334,38,chrome,7);
    rect(209,334,326,27,satin,4);
    for (let x=220; x<530; x+=10) rect(x,337,6,19,'#232626',2);
    rect(204,359,336,13,rim,4);
    rect(207,51,330,bianca ? 103 : 137,satin,8);
    path('M210 54H533M211 58V172','none','#ffffffe0',2);
    path('M213 56H395L246 150H213Z','#fff9ee21');
    rect(209,bianca ? 146 : 181,326,10,rim,3);
    for (const side of [-1,1]) {
        const x = 372 + side*126;
        const wand = `M${x} ${bianca ? 120 : 181}v27q0 12 ${side*10} 20l${side*33} 31q${side*6} 6 ${side*6} 23v31`;
        path(wand,'none','#131313',13);
        path(wand,'none','#c5c5bb',9);
        path(wand,'none','#fff',2,{transform:'translate(-2 0)'});
        const tip = x+side*49;
        rect(tip-8,bianca ? 238 : 299,16,20,chrome,3);
        rect(x-12,bianca ? 129 : 189,24,26,chrome,7);
    }
    if (bianca) {
        for (const x of [246,498]) {
            oval(x,98,35,35,chrome);
            oval(x,99,31,32,wood);
            for (let i=0; i<6; i++) oval(x,74,8,10,wood,{transform:`rotate(${i*60} ${x} 99)`});
            oval(x,99,12,12,rim);
        }
        gauge(452,122,19);
        rect(279,88,44,30,black,5);
        label(301,107,'LCC',13,'#b8eafe');
        rect(331,86,82,142,chrome,22);
        rect(324,118,96,16,rim,7);
        rect(334,140,76,17,rim,6);
        rect(340,66,64,38,chrome,8);
        rect(326,64,106,19,wood,10);
        gauge(372,113,25);
        path('M411 175l24 -26','none',rim,13);
        rect(428,132,16,45,wood,7);
        label(299,74,'LELIT',10,'#272420');
    } else {
        for (const x of [248,291,334]) {
            oval(x,96,18,18,rim);
            oval(x,96,14,14,'#172025',{stroke:'#90e0ff','stroke-width':2});
            oval(x,96,12,12,satin);
            label(x,100,x===248?'1':x===291?'2':'≈',13,'#222');
        }
        gauge(404,96,31);
        rect(454,77,61,38,black,5);
        label(484,101,'LCC',17,'#abedff');
        label(373,160,'L E L I T',17,'#303332',{'font-weight':800});
        rect(319,188,106,20,chrome,5);
        rect(323,205,98,8,rim,4);
        rect(530,71,26,48,black,6);
    }
    const glint = gradient('glint','ffffed00 fff7cf55 ffffff00');
    path('M277 55H340L275 145H212Z',glint,'none',0,{class:'steel-glint'});
    // Portafilter and a clear double-wall glass.
    rect(326,213,92,26,chrome,7);
    rect(320,210,104,8,rim,3);
    rect(414,220,63,13,rim,4);
    rect(454,214,113,25,bianca ? wood : gradient('handle','343637 494b4d 191a1c 09090a','y'),11);
    rect(453,215,12,23,rim,3);
    rect(337,237,70,8,rim,4);
    rect(355,244,34,11,chrome,4);
    rect(289,328,166,34,black,7);
    rect(292,327,160,10,'#42413c',4);
    rect(293,338,158,22,'#101214',4);
    const scale = label(372,355,'',17,'#ffcf86');
    const reflection = gradient('reflection','fff8d51a e0eced50 634a4211','y');
    path('M300 249L323 245 351 322H306Z M423 256L451 257 430 323H410Z',reflection);
    path('M256 196L279 205 287 318H252Z M477 239H496V316H464Z',glass,'none',0,{opacity:.17});
    oval(372,329,63,7,shadow);
    const stream = path('','none','#c98642',4);
    const crema = gradient('crema','fbd17d b86325 ffb640 c26420 f6b946','d');
    const coffee = gradient('espresso','d78025 812f0f 421709 21100a','y');
    path('M414 289C459 272 449 319 407 316','none',glass,9);
    const cup = 'M326 279Q329 327 347 329H397Q415 327 418 279Z';
    path(cup,'#f9ffff20','#eeeada',2);
    const clip = svg(defs,'clipPath',{id:'studio-cup'});
    svg(clip,'path',{d:cup});
    const liquid = rect(326,327,92,50,coffee,0,{'clip-path':'url(#studio-cup)'});
    const foam = oval(372,320,37,5,crema);
    const swirl = oval(372,320,12,2,'none',{stroke:'#ffe8a6','stroke-width':1.7});
    const speckles = Array.from({length:16}, (_, i) =>
        oval(0,0,.6+i%3*.4,.55,i%3 ? '#f5c264' : '#75320d'));
    path(cup,glass);
    oval(372,279,46,5,'none',{stroke:'#fffcec','stroke-width':2});
    for (let i=0;i<3;i++) path('M0 0C-34 -35 40 -59 -6 -99','none','#ffead9',4,
        {class:'vapor vapor-'+i, transform:`translate(${335+i*34} 278)`});
    // Single-dose grinder, smoked hopper and tactile indexed collar.
    oval(650,378,111,23,shadow);
    rect(579,346,149,32,black,14);
    rect(588,351,132,6,gold,3);
    rect(605,103,96,250,black,16);
    path('M595 43H710L691 120H615Z','#17131299');
    for (let i=0;i<40;i++) {
        const row = Math.floor(i/6);
        beanShape(620-row+((i*17)%83),106-row*7+Math.sin(i)*4,i*133,.77);
    }
    path('M595 43H710L691 120H615Z',glass,'#ffffff82',2);
    rect(590,35,125,16,wood,6);
    rect(579,110,148,126,black,24);
    rect(624,224,58,37,chrome,7);
    rect(617,281,72,66,satin,13);
    oval(653,282,37,7,'#141212',{stroke:'#ddd4c8','stroke-width':3});
    oval(653,174,68,68,shadow);
    oval(653,174,62,62,gold);
    oval(653,174,59,59,black);
    const ring = svg(scene,'g');
    ticks(ring,653,174,55,60,'#e7d7b6');
    svg(ring,'circle',{cx:653,cy:135,r:4,fill:'#ffb45c'});
    oval(653,174,33,33,'#13181a');
    const dial = label(653,181,'',21,'#ffe1ad');
    path('M646 101h14l-7 10Z','#ffd7a2');
    // Gusseted bag. Keep the illustrated label underneath for offline photos.
    oval(117,380,119,25,shadow);
    path('M46 154L176 150 195 368 176 382 27 378 36 233Z',gradient('bag','74301b d66b39 f6a057 e6743c b24e26 7e321c 402013'));
    path('M46 154L175 150 172 173 46 177Z',wood);
    path('M34 247L67 180 42 269 47 349 27 378Z','#75381466');
    path('M174 176L163 335 194 368Z','#61240866');
    rect(51,211,110,124,'#fff0c9',2);
    oval(106,251,26,26,'#df6b38');
    path('M51 274L82 248 105 267 127 242 161 273V286H51Z','#255149');
    label(106,307,String(bean.name).slice(0,13),12,'#3b251a',{'font-weight':700});
    label(106,322,String(bean.roastLevel || '').toUpperCase(),9,'#654634');
    const photo = bean.imageUrl || bean.image;
    if (photo) svg(scene,'image',{ x:51,y:211,width:110,height:124,href:photo,preserveAspectRatio:'xMidYMid slice' });
    for (const [x,y,r] of [[191,391,23],[219,387,-49],[246,400,14],[58,391,-30],[274,388,55]]) beanShape(x,y,r);

    return ({grind, weight, progress=1, pouring=false}) => {
        dial.textContent = grind === '' ? '–' : String(Number(grind));
        ring.setAttribute('transform',`rotate(${Number(grind)*60} 653 174)`);
        scale.textContent = pouring ? '•••' : Number(weight)>0 ? weight + ' g' : '—';
        const visible = Number(weight)>0 ? 'visible' : 'hidden';
        for (const node of [liquid,foam,swirl,...speckles]) node.setAttribute('visibility',visible);
        const y = 325 - progress * Math.min(41, Number(weight)*0.91);
        const radius = 24 + (325-y)*0.46;
        liquid.setAttribute('y',y);
        foam.setAttribute('cy',y);
        foam.setAttribute('rx',radius);
        foam.setAttribute('ry',2+progress*4);
        speckles.forEach((dot,i) => {
            dot.setAttribute('cx',372+radius*.82*Math.cos(i*1.8+progress*3));
            dot.setAttribute('cy',y+2*Math.sin(i*5+progress*5));
        });
        swirl.setAttribute('cy',y);
        swirl.setAttribute('rx',radius*(.5+.35*Math.sin(progress*28)));
        swirl.setAttribute('opacity',pouring ? .8 : .4);
        stream.setAttribute('d',pouring ? `M369 254Q${367+Math.sin(32*progress)} 269 370 ${y} M376 254L375 ${y}` : '');
        stream.setAttribute('stroke',progress<.3 ? '#88330d' : progress<.7 ? '#cf6e23' : '#ecad57');
    };
};
