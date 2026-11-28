var Kn=Object.defineProperty;var Qn=(i,t)=>{for(var e in t)Kn(i,e,{get:t[e],enumerable:!0})};var ae={background:"#131722",grid:"#1e2430",border:"#2a2e39",text:"#9aa4b8",textStrong:"#dfe4ee",textMuted:"#787b86",crosshair:"#7c8798",badge:"#3a3f4b",volumeUp:"rgba(38, 166, 154, 0.45)",volumeDown:"rgba(239, 83, 80, 0.45)",drawing:"#f0b90b"},rt=12,Jn=4,ti=[0,.236,.382,.5,.618,.786,1],ei=new Set(["trendline","hline","rect","fib","measure","longpos","shortpos","frvp","eraser"]),sn={accountSize:1e4,riskPercent:1,lotSize:1,leverage:1,qtyPrecision:2},Dt=24,Ie={color:"#f0b90b",lineWidth:1.4,lineStyle:"solid"},an={solid:[],dashed:[6,4],dotted:[2,3]};function ni(i){let t=i&&i.settings||{},e=an[t.lineStyle]?t.lineStyle:Ie.lineStyle,n=typeof t.color=="string"&&/^#[0-9a-f]{6}$/i.test(t.color)?t.color:Ie.color,o=Math.min(Math.max(Number(t.lineWidth)||Ie.lineWidth,.5),8);return{color:n,width:o,lineStyle:e,dash:an[e]}}var D=(i,t,e)=>Math.min(Math.max(i,t),e),le=new Map;function st(i,t){let e=`${i}|${t}`,n=le.get(e);if(n!==void 0)return n;let o=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(i||"");if(!o)return i;let l=`rgba(${parseInt(o[1],16)}, ${parseInt(o[2],16)}, ${parseInt(o[3],16)}, ${t})`;return le.size>256&&le.clear(),le.set(e,l),l}var re=new Map;function ln(i){let t=String(i||""),e=re.get(t);if(e)return e;let n=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(t),o=.09;n&&(o=(.2126*parseInt(n[1],16)+.7152*parseInt(n[2],16)+.0722*parseInt(n[3],16))/255);let l=o>.55?{base:"#5d606b",strong:"#131722",muted:"#787b86"}:{base:"#9aa4b8",strong:"#dfe4ee",muted:"#787b86"};return re.size>32&&re.clear(),re.set(t,l),l}var rn=new Map;function ce(i){let t=rn.get(i);return t||(t=new Intl.NumberFormat("en-US",{minimumFractionDigits:i,maximumFractionDigits:i}),rn.set(i,t)),t}function cn(i,t){if(!Number.isFinite(i)||i<=0)return 1;let e=i/Math.max(1,t),n=Math.pow(10,Math.floor(Math.log10(e))),o=e/n,l=10;return o<=1?l=1:o<=2?l=2:o<=2.5?l=2.5:o<=5&&(l=5),l*n}var ii=i=>!Number.isFinite(i)||i<=0?2:D(Math.ceil(-Math.log10(i)),0,8);function dn(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function oi(i,t,e,n,o,l){let a=o-e,r=l-n,c=a*a+r*r;if(c===0)return Math.hypot(i-e,t-n);let d=((i-e)*a+(t-n)*r)/c;return d=D(d,0,1),Math.hypot(i-(e+d*a),t-(n+d*r))}var de=class{constructor(t,e){if(this.canvas=t,this.ctx=t.getContext("2d"),this.overlay=e,this.octx=e.getContext("2d"),this.options={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#26a69a",downColor:"#ef5350",upBorderColor:"#26a69a",downBorderColor:"#ef5350",upWickColor:"#26a69a",downWickColor:"#ef5350",borderVisible:!0,wickVisible:!0,lineColor:"#4c9aff"},this.ui=ln(this.options.background),this.volumeVisible=!0,this.meta={},this.indicators=[],this.drawings=[],this.tool="cursor",this.selectedId=null,this.pendingDrawing=null,this.dragging=null,this.panning=null,this.manualScale=null,this.axisDrag=null,this.timeDrag=null,this.lastPrice=null,this.mouse={x:null,y:null,inside:!1},this.pointers=new Map,this.pinch=null,this.momentum=null,this.legendHits=[],this.onLegendClick=null,this.profileCache=new WeakMap,this.width=10,this.height=10,this.count=0,this.view={offset:0,count:120},this.chartShift=10,this.precision=5,this.geom=null,this.needsBase=!0,this.needsOverlay=!0,this.frame=null,this.labelCache=new Map,this.heikin=null,this.onRenderStats=null,this.onDrawingsChange=null,this.onViewChange=null,this.onToolChange=null,this.onDrawingClick=null,this.raf=typeof requestAnimationFrame=="function"?o=>requestAnimationFrame(o):o=>setTimeout(o,16),this.bindEvents(),typeof ResizeObserver<"u"){this.resizeObserver=new ResizeObserver(()=>this.resize());for(let o of[t.parentElement,document.documentElement])o&&this.resizeObserver.observe(o)}let n=globalThis.window;n?.addEventListener?.("resize",()=>this.resize()),n?.addEventListener?.("orientationchange",()=>this.resize()),document.addEventListener("fullscreenchange",()=>this.resize()),n?.visualViewport?.addEventListener?.("resize",()=>this.resize()),this.resize()}setData(t,e={},{preserveView:n=!1}={}){let o=t.length;this.times=new Float64Array(o),this.open=new Float64Array(o),this.high=new Float64Array(o),this.low=new Float64Array(o),this.close=new Float64Array(o),this.volume=new Float64Array(o);for(let a=0;a<o;a++){let r=t[a];this.times[a]=r[0],this.open[a]=r[1],this.high[a]=r[2],this.low[a]=r[3],this.close[a]=r[4],this.volume[a]=r[5]||0}let l=this.count;if(this.count=o,this.meta=e||{},this.formatters=this.buildFormatters(this.meta.timezone||"UTC"),this.precision=this.pickPrecision(o?this.close[o-1]:1,this.meta),this.labelCache.clear(),this.heikin=null,this.lastPrice=null,n&&l>0){let a=o-l;this.view={offset:this.view.offset+Math.max(0,a),count:this.view.count}}else this.autoView(),this.manualScale=null;this.invalidate()}setIndicators(t){this.indicators=(t||[]).filter(e=>e&&e.ok),this.invalidate()}updateSpot(t,e=null){if(!this.count||!Number.isFinite(t))return!1;let n=this.count-1;return e!==null&&this.times[n]>e?!1:(this.close[n]=t,this.open[n]=Number.isFinite(this.open[n])?this.open[n]:t,this.high[n]=Math.max(this.high[n],t),this.low[n]=Math.min(this.low[n],t),this.lastPrice=t,this.precision=this.pickPrecision(t,this.meta),this.invalidate(),!0)}updateLive(t,e=null){if(!this.count)return!1;let n=!1,o=0,l=this.count,a=l-1,r=(d,u)=>{this.times[d]=u[0],this.open[d]=u[1],this.high[d]=u[2],this.low[d]=u[3],this.close[d]=u[4],this.volume[d]=u[5]||0,n=!0},c=d=>{let u=(h,f)=>{let m=new Float64Array(this.count+1);return m.set(h),m[this.count]=f,m};this.times=u(this.times,d[0]),this.open=u(this.open,d[1]),this.high=u(this.high,d[2]),this.low=u(this.low,d[3]),this.close=u(this.close,d[4]),this.volume=u(this.volume,d[5]||0),this.count+=1,o+=1,n=!0};for(let d of t||[])if(!(!Array.isArray(d)||d.length<5)){if(this.count&&d[0]===this.times[this.count-1])r(this.count-1,d);else if(this.count&&d[0]>this.times[this.count-1])c(d);else for(let u=Math.max(0,this.count-24);u<this.count;u++)if(this.times[u]===d[0]){r(u,d);break}}if(Number.isFinite(e)&&(this.lastPrice=e),!n&&!Number.isFinite(e))return!1;if(o){let d=this.view.offset+this.view.count-l;d>=-.5&&(this.view.offset=this.clampOffset(this.count-this.view.count+Math.max(0,d))),this.heikin=null}return this.precision=this.pickPrecision(this.close[this.count-1],this.meta),this.invalidate(),!0}setOptions(t){this.options={...this.options,...t},this.ui=ln(this.options.background),this.invalidate()}setVolumeVisible(t){let e=!!t;e!==this.volumeVisible&&(this.volumeVisible=e,this.invalidate())}setDrawings(t){this.drawings=Array.isArray(t)?t.filter(Boolean):[],this.selectedId&&!this.drawings.some(e=>e.id===this.selectedId)&&(this.selectedId=null),this.invalidate()}getDrawings(){return this.drawings}setTool(t){this.tool=t||"cursor",this.pendingDrawing=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy",this.onToolChange?.(this.tool),this.invalidateOverlay()}cancelAction(){this.pendingDrawing=null,this.selectedId=null,this.setTool("cursor"),this.invalidate()}deleteSelected(){!this.selectedId||this.getDrawing(this.selectedId)?.locked||(this.drawings=this.drawings.filter(e=>e.id!==this.selectedId),this.selectedId=null,this.emitDrawings(),this.invalidate())}removeDrawing(t){let e=this.drawings.length;this.drawings=this.drawings.filter(n=>n.id!==t),this.drawings.length!==e&&(this.selectedId===t&&(this.selectedId=null),this.emitDrawings(),this.invalidate())}selectDrawing(t){let e=this.getDrawing(t);return this.selectedId=e?e.id:null,this.invalidate(),!!e}duplicateDrawing(t){let e=this.getDrawing(t);if(!e)return null;let n=JSON.parse(JSON.stringify(e));return n.id=`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,n.locked=!1,n.p1={...n.p1,index:n.p1.index+4},n.p2&&(n.p2={...n.p2,index:n.p2.index+4}),this.drawings.push(n),this.selectedId=n.id,this.emitDrawings(),this.invalidate(),n.id}setDrawingLocked(t,e){let n=this.getDrawing(t);n&&(n.locked=!!e,this.emitDrawings(),this.invalidate())}getViewState(){return{offset:this.view.offset,count:this.view.count,manualScale:this.manualScale?{...this.manualScale}:null}}setViewState(t){if(!t||!this.count)return!1;let e=D(Number(t.count)||this.view.count,rt,Math.max(rt,this.count));this.view={offset:this.clampOffset(Number(t.offset)||0,e),count:e};let n=t.manualScale;return this.manualScale=n&&Number.isFinite(n.min)&&Number.isFinite(n.max)&&n.max>n.min?{min:n.min,max:n.max}:null,this.invalidate(),!0}clearDrawings(){this.drawings=[],this.selectedId=null,this.pendingDrawing=null,this.emitDrawings(),this.invalidate()}emitDrawings(){this.onDrawingsChange?.(this.drawings)}autoView(){if(!this.count){this.view={offset:0,count:120};return}let t=Math.min(this.count,190),e=this.count-t;this.view={offset:e>0?this.clampOffset(e+this.chartShift,t):0,count:t}}setChartShift(t){let e=D(Math.round(Number(t)||0),0,60);if(e===this.chartShift)return;let n=this.count,o=n?Math.abs(this.view.offset+this.view.count-n-this.chartShift)<1.5:!0;if(this.chartShift=e,n){let l=o?this.view.count>=n?0:Math.max(0,n-this.view.count+e):this.view.offset;this.view={offset:this.clampOffset(l,this.view.count),count:this.view.count}}this.invalidate()}minOffset(t=this.count,e=this.view.count){return t?-Math.max(0,Math.min(e,t)-rt):0}maxOffset(t=this.count,e=this.view.count){return t?Math.max(0,t-Math.min(Math.max(rt,1),e)):0}clampOffset(t,e=this.view.count){return D(t,this.minOffset(this.count,e),this.maxOffset(this.count,e))}resetView(){this.autoView(),this.manualScale=null,this.invalidate()}resetPriceScale(){this.manualScale=null,this.invalidate()}pickPrecision(t,e={}){return 5}buildFormatters(t){let e=n=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:t,...n})}catch{return new Intl.DateTimeFormat("en-US",n)}};return{time:e({hour:"2-digit",minute:"2-digit",hour12:!1}),day:e({month:"short",day:"numeric"}),dayYear:e({month:"short",day:"numeric",year:"numeric"}),month:e({month:"short",year:"2-digit"}),full:e({month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:!1}),dayKey:e({year:"numeric",month:"2-digit",day:"2-digit"})}}formatCached(t,e){let n=`${t}|${e}`,o=this.labelCache.get(n);if(o)return o;let l=this.formatters?.[t]||this.formatters?.time,a=l?l.format(e):"";return this.labelCache.size>6e3&&this.labelCache.clear(),this.labelCache.set(n,a),a}isIntraday(){return["1m","5m","15m","30m","1h"].includes(this.meta.interval)}priceLabel(t,e=this.precision){return Number.isFinite(t)?ce(e).format(t):"\u2014"}resize(){let t=this.canvas.parentElement;if(!t)return;let e=t.getBoundingClientRect(),n=Math.max(120,Math.floor(e.width)),o=Math.max(120,Math.floor(e.height)),l=window.devicePixelRatio||1;if(!(n===this.width&&o===this.height&&l===this.dpr)){this.width=n,this.height=o,this.dpr=l;for(let a of[this.canvas,this.overlay])a.width=Math.floor(this.width*l),a.height=Math.floor(this.height*l),a.style.width=`${this.width}px`,a.style.height=`${this.height}px`,a.getContext("2d").setTransform(l,0,0,l,0,0);this.invalidate()}}layout(){let e=Number.isFinite(this.precision)?this.precision:5,n=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:0,o=ce(e).format(Number.isFinite(n)?n:0),l=D(Math.ceil(o.length*6.6)+16,72,150),a=8,r=24,c=38,d=Math.max(c+20,this.width-l),u=d-c,h=Math.max(20,this.height-a-r),f=this.indicators.filter(L=>L.pane==="separate").slice(0,Jn),m=6,v=f.length?D(h*.18,50,110):0,g=Math.max(70,h-f.length*(v+m)),y=this.volumeVisible?Math.min(g*.17,84):0,b=g-y-(y?6:0),x={x:c,y:a,w:u,h:b},M={x:c,y:a+b+(y?6:0),w:u,h:y},C=[],k=a+g+m;for(let L=0;L<f.length;L++)C.push({x:c,y:k,w:u,h:v}),k+=v+m;return{padLeft:38,padRight:l,padTop:a,padBottom:r,plotLeft:c,plotRight:d,usableWidth:u,plotHeight:h,candleRect:x,volumeRect:M,separateRect:C,separate:f,priceHeight:g}}visible(){let t=this.count,e=D(this.view.count,Math.min(rt,t),Math.max(rt,t)),n=this.clampOffset(this.view.offset,e);return this.view={offset:n,count:e},{offset:n,count:e,start:Math.max(0,Math.floor(n)),end:Math.min(t,Math.ceil(n+e))}}priceExtent(t,e){let n=1/0,o=-1/0;for(let a=t;a<e;a++)this.low[a]<n&&(n=this.low[a]),this.high[a]>o&&(o=this.high[a]);for(let a of this.indicators)if(a.pane!=="separate"){for(let r of a.plots)if(r.type!=="histogram")for(let c=t;c<e;c++){let d=r.values[c];d!=null&&(d<n&&(n=d),d>o&&(o=d))}}if(Number.isFinite(this.lastPrice)&&(n=Math.min(n,this.lastPrice),o=Math.max(o,this.lastPrice)),!Number.isFinite(n)||!Number.isFinite(o))return{min:0,max:1};n===o&&(n-=1,o+=1);let l=(o-n)*.07;return{min:n-l,max:o+l}}paneExtent(t){let e=1/0,n=-1/0;for(let l of t.plots)if(l.type!=="histogram")for(let a=0;a<l.values.length;a++){let r=l.values[a];r!=null&&(r<e&&(e=r),r>n&&(n=r))}t.plots.some(l=>l.type==="histogram")&&(e=Math.min(e,0),n=Math.max(n,0));for(let l of t.levels||[])e=Math.min(e,l.value),n=Math.max(n,l.value);if(!Number.isFinite(e)||!Number.isFinite(n))return{min:0,max:1};e===n&&(e-=1,n+=1);let o=(n-e)*.1;return{min:e-o,max:n+o}}axisScale(t,e,n){if(this.options.logScale&&t.min>0){let l=Math.log(t.min),a=Math.log(t.max);return{toY:r=>e+(a-Math.log(Math.max(r,t.min*1e-6)))/(a-l)*n,toPrice:r=>Math.exp(a-(r-e)/n*(a-l))}}return{toY:l=>e+(t.max-l)/(t.max-t.min)*n,toPrice:l=>t.max-(l-e)/n*(t.max-t.min)}}heikinArrays(){if(this.heikin)return this.heikin;let t=this.count,e=new Float64Array(t),n=new Float64Array(t),o=new Float64Array(t),l=new Float64Array(t);for(let a=0;a<t;a++){let r=(this.open[a]+this.high[a]+this.low[a]+this.close[a])/4,c=a===0?(this.open[a]+this.close[a])/2:(e[a-1]+l[a-1])/2;e[a]=c,l[a]=r,n[a]=Math.max(this.high[a],c,r),o[a]=Math.min(this.low[a],c,r)}return this.heikin={open:e,high:n,low:o,close:l},this.heikin}invalidate(){this.needsBase=!0,this.needsOverlay=!0,this.onViewChange?.(),this.schedule()}invalidateOverlay(){this.needsOverlay=!0,this.schedule()}schedule(){this.frame||(this.frame=this.raf(()=>{this.frame=null,this.flush()}))}flush(){this.needsBase&&(this.needsBase=!1,this.drawBase(),this.needsOverlay=!0),this.needsOverlay&&(this.needsOverlay=!1,this.drawOverlay())}drawBase(){let t=performance.now(),e=this.ctx;if(e.clearRect(0,0,this.width,this.height),e.fillStyle=this.options.background,e.fillRect(0,0,this.width,this.height),!this.count){e.fillStyle=this.ui.base,e.font="13px ui-sans-serif, system-ui, -apple-system, sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText("No data",this.width/2,this.height/2),this.geom=null,this.onRenderStats?.({ms:performance.now()-t,bars:0,indicators:this.indicators.length});return}let n=this.layout(),{start:o,end:l,offset:a,count:r}=this.visible();if(l<=o)return;let c=this.manualScale?{min:this.manualScale.min,max:this.manualScale.max}:this.priceExtent(o,l),d=this.axisScale(c,n.candleRect.y,n.candleRect.h),u=m=>n.plotLeft+n.usableWidth*((m-a+.5)/r),h=n.usableWidth/r,f=0;for(let m=o;m<l;m++)f=Math.max(f,this.volume[m]);f||(f=1),this.geom={layout:n,xOf:u,toY:d.toY,toPrice:d.toPrice,extent:c,start:o,end:l,offset:a,count:r,barWidth:h,volumeMax:f,paneExtents:n.separate.map(m=>this.paneExtent(m))},this.options.showGrid&&this.drawGrid(e,this.geom),this.drawIndicatorShapes(e,this.geom,"back"),this.volumeVisible&&this.drawVolume(e,this.geom),this.drawPriceSeries(e,this.geom),this.drawOverlays(e,this.geom),this.drawMarkers(e,this.geom),this.drawIndicatorShapes(e,this.geom,"front"),this.drawSeparatePanes(e,this.geom),this.drawAxes(e,this.geom),this.drawLastPrice(e,this.geom),this.drawDrawings(e,this.geom),this.onRenderStats?.({ms:performance.now()-t,bars:l-o,indicators:this.indicators.length})}drawGrid(t,e){let{layout:n,extent:o,toY:l,start:a,end:r}=e,c=cn(o.max-o.min,D(n.candleRect.h/26,6,40)),d=this.precision;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.lineWidth=1,t.strokeStyle=this.options.gridColor;let u=ce(d),h=Math.ceil(o.min/c)*c,f=this.lastPaneBottom(n);t.beginPath();for(let y=h;y<=o.max;y+=c){let b=Math.round(l(y))+.5;b<n.candleRect.y-1||b>n.candleRect.y+n.candleRect.h+1||(t.moveTo(n.plotLeft,b),t.lineTo(n.plotRight,b))}t.stroke(),t.beginPath();for(let y of this.timeTicks(e)){let b=Math.round(e.xOf(y))+.5;t.moveTo(b,n.padTop),t.lineTo(b,f)}t.stroke();let m=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:null,v=Number.isFinite(m)?l(m):null,g=this.positionTagYs(e);t.fillStyle=this.ui.base;for(let y=h;y<=o.max;y+=c){let b=Math.round(l(y))+.5;b<n.candleRect.y-1||b>n.candleRect.y+n.candleRect.h+1||v!=null&&Math.abs(b-v)<13||g.some(x=>Math.abs(x-b)<11)||t.fillText(u.format(y),this.width-8,b)}}lastPaneBottom(t){if(!t.separateRect.length)return t.candleRect.y+t.candleRect.h;let e=t.separateRect[t.separateRect.length-1];return e.y+e.h}timeTicks(t){let e=Math.max(1,Math.ceil(84/Math.max(t.barWidth,1))),n=[];for(let o=t.start;o<t.end;o+=e)n.push(o);return n}drawVolume(t,e){let n=e.layout.volumeRect;if(!n.h)return;let o=Math.max(1,e.barWidth*.64),l=[[],[]],a=n.h-2;for(let c=e.start;c<e.end;c++){let d=this.volume[c]/e.volumeMax*a;l[this.close[c]>=this.open[c]?0:1].push(e.xOf(c)-o/2,n.y+n.h-d,Math.max(1,d))}let r=[st(this.options.upColor,.45),st(this.options.downColor,.45)];for(let c=0;c<2;c++){let d=l[c];if(d.length){t.fillStyle=r[c],t.beginPath();for(let u=0;u<d.length;u+=3)t.rect(d[u],d[u+1],o,d[u+2]);t.fill()}}t.fillStyle=this.options.gridColor,t.fillRect(n.x,n.y-4,n.w,1),t.fillStyle=this.ui.base,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="top",t.fillText(`VOL ${dn(e.volumeMax)}`,n.x+6,n.y+2)}drawPriceSeries(t,e){let{layout:n,start:o,end:l}=e,a=this.options.chartType,r=n.candleRect;if(t.save(),t.beginPath(),t.rect(r.x,r.y,r.w,r.h),t.clip(),a==="line"||a==="area"){this.drawCloseLine(t,e,a==="area"),t.restore();return}let c=a==="heikin"?this.heikinArrays():{open:this.open,high:this.high,low:this.low,close:this.close},d=this.options.upColor,u=this.options.downColor,h=this.options.upBorderColor||d,f=this.options.downBorderColor||u,m=this.options.upWickColor||h,v=this.options.downWickColor||f,g=this.options.borderVisible!==!1,y=this.options.wickVisible!==!1;if(a==="bars"){let k=Math.max(2,Math.min(5,e.barWidth*.35));t.lineWidth=1;for(let L=o;L<l;L++){let w=c.close[L]>=c.open[L];t.strokeStyle=g?w?h:f:y?w?m:v:w?d:u;let N=Math.round(e.xOf(L))+.5,$=e.toY(c.high[L]),z=e.toY(c.low[L]),S=e.toY(c.open[L]),T=e.toY(c.close[L]);t.beginPath(),y&&(t.moveTo(N,$),t.lineTo(N,z)),t.moveTo(N-k,S),t.lineTo(N,S),t.moveTo(N,T),t.lineTo(N+k,T),t.stroke()}t.restore();return}let b=Math.max(1,Math.round((e.barWidth*.7-1)/2)*2+1),x=e.barWidth<1.5,M={up:[],down:[]},C={up:[],down:[]};for(let k=o;k<l;k++){let w=c.close[k]>=c.open[k]?"up":"down",N=Math.round(e.xOf(k)),$=e.toY(c.high[k]),z=e.toY(c.low[k]);if(x){M[w].push(N+.5,$,z);continue}let S=e.toY(c.open[k]),T=e.toY(c.close[k]),A=N-Math.floor((b-1)/2),B=Math.round(Math.min(S,T)),O=Math.max(1,Math.round(Math.abs(T-S)));C[w].push(A,B,b,O),y&&M[w].push(A+Math.floor((b-1)/2)+.5,$,z)}if(y||x)for(let k of["up","down"]){let L=M[k];if(L.length){t.strokeStyle=x?k==="up"?d:u:k==="up"?m:v,t.lineWidth=1,t.beginPath();for(let w=0;w<L.length;w+=3)t.moveTo(L[w],L[w+1]),t.lineTo(L[w],L[w+2]);t.stroke()}}for(let k of["up","down"]){let L=C[k];if(L.length){t.fillStyle=a==="hollow"?this.options.background:k==="up"?d:u,t.beginPath();for(let w=0;w<L.length;w+=4)t.rect(L[w],L[w+1],L[w+2],L[w+3]);t.fill()}}if(g)for(let k of["up","down"]){let L=C[k];if(!L.length)continue;t.strokeStyle=k==="up"?h:f,t.lineWidth=1,t.beginPath();let w=!1;for(let N=0;N<L.length;N+=4){let $=L[N+2],z=L[N+3];$<3||z<2||(t.rect(L[N]+.5,L[N+1]+.5,$-1,z-1),w=!0)}w&&t.stroke()}t.restore()}drawCloseLine(t,e,n){let{layout:o,start:l,end:a}=e,r=o.candleRect.y+o.candleRect.h;t.beginPath();let c=!1;for(let d=l;d<a;d++){let u=e.xOf(d),h=e.toY(this.close[d]);c?t.lineTo(u,h):(t.moveTo(u,h),c=!0)}t.lineWidth=1.6,t.strokeStyle=this.options.lineColor,t.stroke(),n&&(t.lineTo(e.xOf(a-1),r),t.lineTo(e.xOf(l),r),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=this.options.lineColor,t.fill(),t.restore())}drawIndicatorShapes(t,e,n="back"){let o=e.layout.candleRect,l=this.indicators.filter(a=>a.pane!=="separate");if(t.save(),t.beginPath(),t.rect(o.x,o.y,o.w,o.h),t.clip(),n==="back")for(let a of l){for(let r of a.boxes||[]){let c=e.xOf(r.x1),d=e.xOf(r.x2);if(d<o.x||c>o.x+o.w)continue;let u=e.toY(r.top),h=e.toY(r.bottom);if(h<o.y||u>o.y+o.h)continue;let f=Math.max(o.x,c-e.barWidth/2),m=Math.min(o.x+o.w,d+e.barWidth/2)-f,v=Math.max(o.y,Math.min(u,h)),g=Math.min(o.y+o.h,Math.max(u,h))-v;m<=0||g<=0||(t.fillStyle=st(r.color||"#2962ff",r.opacity??.15),t.fillRect(f,v,m,g),r.border&&(t.strokeStyle=st(r.border,r.borderOpacity??.8),t.lineWidth=r.borderWidth||1,t.strokeRect(f+.5,v+.5,m-1,g-1)))}for(let r of a.lines||[]){let c=e.xOf(r.x1),d=e.toY(r.y1),u=e.xOf(r.x2),h=e.toY(r.y2);Math.max(c,u)<o.x||Math.min(c,u)>o.x+o.w||(t.strokeStyle=r.color||"#787b86",t.lineWidth=r.width||1,t.setLineDash(r.dash||[]),t.beginPath(),t.moveTo(c,d),t.lineTo(u,h),t.stroke(),t.setLineDash([]))}}else for(let a of l)for(let r of a.labels||[]){let c=e.xOf(r.x),d=e.toY(r.y);if(c<o.x-80||c>o.x+o.w+80||d<o.y||d>o.y+o.h)continue;let u=r.size||10;t.font=`${u}px ui-sans-serif, system-ui, -apple-system, sans-serif`,t.textAlign=r.align==="left"?"left":r.align==="center"?"center":"right",t.textBaseline="middle";let h=String(r.text??"").split(`
`),f=u+3,m=f*h.length,v=d-m/2;if(r.background){let g=0;for(let b of h)g=Math.max(g,t.measureText(b).width);let y=t.textAlign==="left"?c-3:t.textAlign==="center"?c-g/2-4:c-g-4;t.fillStyle=r.background,t.fillRect(y,v-2,g+8,m+4)}t.fillStyle=r.color||"#dfe4ee";for(let g of h)t.fillText(g,c,v+f/2),v+=f}t.restore()}drawOverlays(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip();for(let o of this.indicators)if(o.pane!=="separate"){for(let l of o.levels||[]){let a=Math.round(e.toY(l.value))+.5;a<n.y||a>n.y+n.h||(t.strokeStyle=l.color,t.setLineDash(l.dash||[]),t.beginPath(),t.moveTo(n.x,a),t.lineTo(e.layout.plotRight,a),t.stroke())}t.setLineDash([]);for(let l of o.plots)this.drawSeries(t,l,n,e.toY,e,e.toY(0))}t.restore()}drawSeries(t,e,n,o,l,a){let r=Math.max(0,l.start),c=Math.min(e.values.length,l.end);if(e.type==="histogram"){let u=Math.max(1,l.barWidth*.62);for(let h=r;h<c;h++){let f=e.values[h];if(f==null)continue;let m=o(f);t.fillStyle=f>=0?e.colorUp:e.colorDown,t.fillRect(l.xOf(h)-u/2,Math.min(m,a),u,Math.max(1,Math.abs(a-m)))}return}t.beginPath();let d=!1;for(let u=r;u<c;u++){let h=e.values[u];if(h==null){d=!1;continue}let f=l.xOf(u),m=o(h);d?t.lineTo(f,m):(t.moveTo(f,m),d=!0)}if(e.type==="area"){t.lineWidth=e.width,t.strokeStyle=e.color,t.stroke(),t.lineTo(l.xOf(c-1),n.y+n.h),t.lineTo(l.xOf(r),n.y+n.h),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=e.color,t.fill(),t.restore();return}t.lineWidth=e.width,t.strokeStyle=e.color,e.dash&&t.setLineDash(e.dash),t.lineJoin="round",t.stroke(),t.setLineDash([])}drawMarkers(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip(),t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle";for(let o of this.indicators)if(o.pane!=="separate")for(let l of o.markers||[]){if(l.index<e.start||l.index>=e.end)continue;let a={high:this.high[l.index],low:this.low[l.index]},r=l.price??(l.position==="below"?a.low:a.high),c=e.xOf(l.index),d=e.toY(r)+(l.position==="below"?9:-9),u=l.position==="below"?1:-1;t.fillStyle=l.color,t.beginPath(),t.moveTo(c,d),t.lineTo(c-4,d-u*6),t.lineTo(c+4,d-u*6),t.closePath(),t.fill(),l.text&&(t.fillStyle=l.color,t.fillText(l.text,c,d+u*10))}t.restore()}drawSeparatePanes(t,e){let n=e.layout;for(let o=0;o<n.separate.length;o++){let l=n.separate[o],a=n.separateRect[o],r=e.paneExtents[o]||this.paneExtent(l),c=this.axisScale(r,a.y,a.h),d=r.min<=0&&r.max>=0?c.toY(0):a.y+a.h,u=cn(r.max-r.min,D(a.h/48,2,4)),h=D(Number.isFinite(l.precision)?l.precision:2,ii(u),8);t.fillStyle=this.options.gridColor,t.fillRect(a.x,a.y-3,a.w,1),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.strokeStyle=this.options.gridColor;let f=Math.ceil(r.min/u)*u;for(let v=f;v<=r.max;v+=u){let g=Math.round(c.toY(v))+.5;t.beginPath(),t.moveTo(a.x,g),t.lineTo(e.layout.plotRight,g),t.stroke(),t.fillStyle=this.ui.base,t.fillText(this.priceLabel(v,h),this.width-8,g)}t.save(),t.beginPath(),t.rect(a.x,a.y,a.w,a.h),t.clip();for(let v of l.levels||[]){if(v.value<r.min||v.value>r.max)continue;let g=Math.round(c.toY(v.value))+.5;t.strokeStyle=v.color,t.setLineDash(v.dash||[]),t.beginPath(),t.moveTo(a.x,g),t.lineTo(e.layout.plotRight,g),t.stroke()}t.setLineDash([]);for(let v of l.plots)this.drawSeries(t,v,a,c.toY,e,d);t.restore();let m=0;for(let v of l.plots)if(v.type!=="histogram")for(let g=e.end-1;g>=e.start;g--){let y=v.values[g];if(y==null)continue;t.fillStyle=v.color,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left";let b=D(c.toY(y)+m,a.y+8,a.y+a.h-8);t.fillText(this.priceLabel(y,h),e.layout.plotRight+6,b),m+=11;break}}}drawAxes(t,e){let n=e.layout;t.fillStyle=ae.border,t.fillRect(n.plotRight,0,1,this.height),t.fillRect(0,this.height-n.padBottom,this.width,1);let o=this.timeTicks(e),l=this.isIntraday();t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle",t.fillStyle=this.ui.base;let a=null;for(let r of o){let c=e.xOf(r);if(c<n.plotLeft+22||c>n.plotRight-22)continue;let d;if(this.meta.interval==="1wk"||this.meta.interval==="1mo")d=this.formatCached("month",this.times[r]);else if(l){let u=this.formatCached("dayKey",this.times[r]);d=u!==a?this.formatCached("day",this.times[r]):this.formatCached("time",this.times[r]),a=u}else d=this.formatCached("day",this.times[r]);t.fillText(d,c,this.height-n.padBottom/2)}}drawLastPrice(t,e){let n=this.count-1;if(n<0)return;let o=Number.isFinite(this.lastPrice)?this.lastPrice:this.close[n],l=e.toY(o),a=e.layout.candleRect;if(l<a.y||l>a.y+a.h)return;let c=this.close[n]>=this.open[n]?this.options.upColor:this.options.downColor;t.strokeStyle=c,t.globalAlpha=.6,t.setLineDash([3,3]),t.beginPath(),t.moveTo(e.layout.plotLeft,Math.round(l)+.5),t.lineTo(e.layout.plotRight,Math.round(l)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let d=this.priceLabel(o);t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let u=Math.min(e.layout.padRight-2,Math.max(40,t.measureText(d).width+12));t.fillStyle=c,t.fillRect(e.layout.plotRight+1,l-9,u,18),t.fillStyle="#0f131a",t.textAlign="center",t.textBaseline="middle",t.fillText(d,e.layout.plotRight+1+u/2,l)}drawDrawings(t,e){if(this.drawings.length){t.save(),t.beginPath(),t.rect(e.layout.plotLeft,e.layout.padTop,e.layout.plotRight-e.layout.plotLeft,this.lastPaneBottom(e.layout)-e.layout.padTop),t.clip();for(let n of this.drawings)this.drawDrawing(t,n,e,n.id===this.selectedId);t.restore(),this.drawDrawingScaleTags(t,e)}}positionTagYs(t){let e=[];for(let n of this.drawings){if(n.type!=="longpos"&&n.type!=="shortpos")continue;let o=this.positionLevels(n);if(o)for(let l of[o.entry,o.target,o.stop]){let a=t.toY(l);Number.isFinite(a)&&e.push(a)}}return e}drawDrawingScaleTags(t,e){let{layout:n}=e,o=Number.isFinite(this.lastPrice)?e.toY(this.lastPrice):null;for(let l of this.drawings){if(l.type!=="longpos"&&l.type!=="shortpos")continue;let a=this.positionLevels(l);if(!a)continue;let r=l.settings||{};if(r.showLabels===!1)continue;let c=[];for(let[d,u,h]of[[a.entry,r.entryColor||this.ui.strong,"entry"],[a.target,r.profitColor||this.options.upColor,"target"],[a.stop,r.lossColor||this.options.downColor,"stop"]]){let f=e.toY(d);!Number.isFinite(f)||f<n.candleRect.y||f>n.candleRect.y+n.candleRect.h||o!=null&&Math.abs(o-f)<14||c.some(m=>Math.abs(m-f)<13)||(c.push(f),this.axisTag(t,e,f,this.priceLabel(d),u))}}}drawDrawing(t,e,n,o){let{xOf:l,toY:a}=n,r=ni(e),c=r.color,d=this.ui.strong,u=l(e.p1.index),h=a(e.p1.price),f=e.p2||e.p1,m=l(f.index),v=a(f.price);if(t.lineWidth=o?r.width+.6:r.width,t.strokeStyle=c,t.fillStyle=st(r.color,.08),e.type==="hline"){t.setLineDash(r.dash),t.beginPath(),t.moveTo(n.layout.plotLeft,h),t.lineTo(n.layout.plotRight,h),t.stroke(),t.setLineDash([]),this.axisTag(t,n,h,this.priceLabel(e.p1.price),c),o&&(t.fillStyle=d,t.beginPath(),t.arc(n.layout.plotRight-7,h,3.5,0,Math.PI*2),t.fill());return}if(e.type==="trendline"||e.type==="measure"){if(t.setLineDash(r.dash),t.beginPath(),t.moveTo(u,h),t.lineTo(m,v),t.stroke(),t.setLineDash([]),o){t.fillStyle=d;for(let[M,C]of[[u,h],[m,v]])t.beginPath(),t.arc(M,C,3.5,0,Math.PI*2),t.fill()}if(e.type==="measure"){let M=f.price-e.p1.price,C=e.p1.price?M/e.p1.price*100:0,k=Math.round(f.index-e.p1.index),L=M>=0?"+":"",w=[`${L}${this.priceLabel(M)} (${L}${C.toFixed(2)}%)`,`${k} bars`],N=(u+m)/2,$=Math.min(h,v)-34;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let z=Math.max(...w.map(S=>t.measureText(S).width))+16;t.fillStyle="rgba(19, 23, 34, 0.92)",t.fillRect(N-z/2,$-8,z,34),t.strokeStyle=c,t.lineWidth=1,t.strokeRect(N-z/2,$-8,z,34),t.fillStyle=M>=0?"#26a69a":"#ef5350",t.textAlign="center",t.textBaseline="middle",t.fillText(w[0],N,$+2),t.fillStyle=this.ui.base,t.fillText(w[1],N,$+17)}return}if(e.type==="longpos"||e.type==="shortpos"){let M=this.positionMetrics(e);if(!M)return;let{levels:C,long:k,settings:L}=M,w=a(C.entry),N=a(C.stop),$=a(C.target),z=this.positionBounds(e,n),S=D(z.left,n.layout.plotLeft,n.layout.plotRight),T=D(z.right,n.layout.plotLeft,n.layout.plotRight);if(T-S<1)return;let A=Math.min(w,$),B=Math.max(w,$),O=Math.min(w,N),H=Math.max(w,N),Q=typeof L.profitColor=="string"?L.profitColor:this.options.upColor,lt=typeof L.lossColor=="string"?L.lossColor:this.options.downColor,mt=typeof L.entryColor=="string"?L.entryColor:this.ui.strong,Tt=L.showLabels!==!1,xt=Number.isFinite(this.lastPrice)?this.lastPrice:C.entry,Yt=D(a(xt),Math.min(A,O),Math.max(B,H)),Pe=Math.abs(C.target-C.entry)||1,Re=Math.abs(C.stop-C.entry)||1,At=(xt-C.entry)*(k?1:-1),ne=D(At/Pe,0,1),Nt=D(-At/Re,0,1);t.save(),t.fillStyle=st(Q,.12+.14*ne),t.fillRect(S,A,T-S,Math.max(1,B-A)),t.fillStyle=st(lt,.12+.14*Nt),t.fillRect(S,O,T-S,Math.max(1,H-O)),Math.abs(Yt-w)>=1&&(t.fillStyle=st(At>=0?Q:lt,.16+.22*Math.max(ne,Nt)),t.fillRect(S,Math.min(w,Yt),T-S,Math.abs(Yt-w))),t.lineWidth=D(Number(L.lineWidth)||1,.5,8);let ie=(P,F)=>{t.strokeStyle=F,t.beginPath(),t.moveTo(S,Math.round(P)+.5),t.lineTo(T,Math.round(P)+.5),t.stroke()};ie($,Q),ie(N,lt),ie(w,mt);let R=Math.min(A,O),I=Math.max(B,H);if(Tt){let P=Number.isFinite(this.lastPrice)?this.lastPrice:C.entry,F=C.entry?(P-C.entry)/C.entry*100*(k?1:-1):0,W=`${F>=0?"+":""}${F.toFixed(2)}%`;t.font="600 10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let V=t.measureText(W).width+11,Y=D(S+6,n.layout.plotLeft+2,n.layout.plotRight-V-2),q=R+13;t.fillStyle="rgba(19, 23, 34, 0.9)",t.fillRect(Y,q-7,V,14),t.fillStyle=F>=0?Q:lt,t.fillText(W,Y+5,q),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif"}if(o){let P=R+24,F=Math.max(P+14,I-10);t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect(S-1.5,P,4,F-P),t.fillRect(T-2.5,P,4,F-P),t.fillStyle=this.ui.strong;for(let W of T-S<130?[]:[C.target,C.entry,C.stop]){let V=a(W);V<R-1||V>I+1||(t.beginPath(),t.arc(S+11,V,3.4,0,Math.PI*2),t.fill())}}t.restore();return}if(e.type==="frvp"){let M=this.volumeProfile(e);if(!M)return;let C=this.frvpSettings(e),k=Math.min(u,m),L=Math.max(u,m),w=Math.max(24,L-k),N=Math.max(8,w*(D(Number(C.width)||100,5,100)/100)),$=C.placement==="left",z=n.layout.candleRect;if(t.save(),t.fillStyle="rgba(41, 98, 255, 0.07)",t.fillRect(k,z.y,w,z.h),C.showValueArea){let A=a(M.vah),B=a(M.val);t.fillStyle=st(C.vaColor,.1),t.fillRect(k,Math.min(A,B),w,Math.abs(B-A))}let S=Math.max(1,z.h/M.bins);for(let A=0;A<M.bins;A++){let B=M.totals[A];if(!B)continue;let O=a(M.min+(A+1)*M.step),H=B/M.peak*N*.92;t.fillStyle=A===M.poc&&C.showPoc?st(C.pocColor,.8):st(C.profileColor,.42),t.fillRect($?k:L-H,O,H,Math.max(1,S-.6))}t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let T=[];C.showValueArea&&T.push(["VAH",M.vah,C.vaColor,!0],["VAL",M.val,C.vaColor,!0]),C.showPoc&&T.push(["POC",M.pocPrice,C.pocColor,!1]);for(let[A,B,O,H]of T){let Q=a(B);if(t.strokeStyle=O,t.setLineDash(H?[3,3]:[]),t.lineWidth=A==="POC"?1.4:1,t.beginPath(),t.moveTo(k,Math.round(Q)+.5),t.lineTo(L,Math.round(Q)+.5),t.stroke(),t.setLineDash([]),!C.showLabels)continue;let lt=`${A} ${this.priceLabel(B)}`,mt=Math.min(n.layout.plotRight-n.layout.plotLeft-6,t.measureText(lt).width+8),Tt=Math.max(n.layout.plotLeft+2,Math.min(k,n.layout.plotRight-mt));t.fillStyle="rgba(19, 23, 34, 0.88)",t.fillRect(Tt,Q-8,mt,16),t.fillStyle=O,t.fillText(lt,Tt+mt-4,Q)}C.showValues&&(t.fillStyle=this.ui.base,t.textAlign=$?"left":"right",t.fillText(ce(0).format(M.total),$?k+4:L-4,z.y+10),t.textAlign="right"),o&&(t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect(k-1.5,z.y,4,z.h),t.fillRect(L-2.5,z.y,4,z.h)),t.restore();return}let g=Math.min(u,m),y=Math.max(u,m),b=Math.min(h,v),x=Math.max(h,v);if(e.type==="rect"){t.fillRect(g,b,y-g,x-b),t.setLineDash(r.dash),t.strokeRect(g,b,y-g,x-b),t.setLineDash([]),o&&this.drawCornerHandles(t,g,b,y,x,d);return}if(e.type==="fib"){t.fillRect(g,b,y-g,x-b),t.setLineDash(r.dash),t.strokeRect(g,b,y-g,x-b),t.setLineDash([]),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let M=(e.settings||{}).showLabels!==!1;for(let C of this.fibLevels(e)){let k=e.p1.price+(f.price-e.p1.price)*C,L=a(k);t.strokeStyle=C===0||C===1?c:st(r.color,.7),t.lineWidth=C===0||C===1?r.width:1,t.beginPath(),t.moveTo(g,L),t.lineTo(y,L),t.stroke(),M&&(t.fillStyle=this.ui.strong,t.fillText(`${C.toFixed(3).replace(/0+$/,"").replace(/\.$/,"")}  ${this.priceLabel(k)}`,y-4,L-7))}o&&this.drawCornerHandles(t,g,b,y,x,d)}}drawCornerHandles(t,e,n,o,l,a){t.save(),t.fillStyle=a,t.strokeStyle=this.options.background,t.lineWidth=1;for(let[r,c]of[[e,n],[o,n],[e,l],[o,l]])t.beginPath(),t.rect(r-3.5,c-3.5,7,7),t.fill(),t.stroke();t.restore()}volumeProfile(t){if(!this.count)return null;let e=t.p2||t.p1,n=Math.round(Math.min(t.p1.index,e.index)),o=Math.round(Math.max(t.p1.index,e.index)),l=D(n,0,this.count-1),a=D(o,0,this.count-1);if(a-l<1)return null;let r=t.settings||{},c=D(Math.round(Number(r.rows)||24),4,200),d=D(Number(r.valueArea)||70,10,95)/100,u=`${l}|${a}|${this.count}|${c}|${d}`,h=this.profileCache.get(t);if(h&&h.key===u)return h.profile;let f=1/0,m=-1/0;for(let w=l;w<=a;w++)this.low[w]<f&&(f=this.low[w]),this.high[w]>m&&(m=this.high[w]);if(!(m>f))return null;let v=(m-f)/c,g=new Array(c).fill(0);for(let w=l;w<=a;w++){let N=this.volume[w]||0;if(!(N>0))continue;let $=D(Math.floor((this.low[w]-f)/v),0,c-1),z=D(Math.floor((this.high[w]-f)/v),0,c-1),S=N/(z-$+1);for(let T=$;T<=z;T++)g[T]+=S}let y=Math.max(...g);if(!(y>0))return null;let b=g.indexOf(y),x=g.reduce((w,N)=>w+N,0),M=b,C=b,k=g[b];for(;k<x*d&&(M>0||C<c-1);){let w=M>0?g[M-1]:-1,N=C<c-1?g[C+1]:-1;N>=w?(C+=1,k+=Math.max(N,0)):(M-=1,k+=Math.max(w,0))}let L={min:f,max:m,step:v,bins:c,totals:g,peak:y,total:x,poc:b,pocPrice:f+(b+.5)*v,vah:f+(C+1)*v,val:f+M*v};return this.profileCache.set(t,{key:u,profile:L}),L}axisTag(t,e,n,o,l){t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let a=Math.min(e.layout.padRight-2,Math.max(42,t.measureText(o).width+12));t.fillStyle=l,t.fillRect(e.layout.plotRight+1,n-9,a,18),t.fillStyle="#131722",t.textAlign="center",t.textBaseline="middle",t.fillText(o,e.layout.plotRight+1+a/2,n)}pointFromPixel(t,e){let n=this.geom;if(!n)return null;let o=n.offset+(t-n.layout.plotLeft)/n.layout.usableWidth*n.count-.5;return{index:D(o,-20,this.count+20),price:n.toPrice(e)}}hitTestDrawing(t,e){let n=this.geom;if(!n||!this.drawings.length)return null;for(let o=this.drawings.length-1;o>=0;o--){let l=this.drawings[o],a=n.xOf(l.p1.index),r=n.toY(l.p1.price),c=l.p2||l.p1,d=n.xOf(c.index),u=n.toY(c.price);if(l.type==="hline"){if(Math.abs(e-r)<=5)return l}else if(l.type==="trendline"||l.type==="measure"){if(oi(t,e,a,r,d,u)<=6)return l}else if(l.type==="frvp"){let h=Math.min(a,d)-4,f=Math.max(a,d)+4,m=n.layout.candleRect;if(t>=h&&t<=f&&e>=m.y&&e<=m.y+m.h)return l}else if(l.type==="longpos"||l.type==="shortpos"){let h=this.positionLevels(l),f=h?Math.min(n.toY(h.target),n.toY(h.stop)):Math.min(r,u),m=h?Math.max(n.toY(h.target),n.toY(h.stop)):Math.max(r,u),v=this.positionBounds(l,n);if(t>=v.left-9&&t<=v.right+9&&e>=f-4&&e<=m+4)return l}else{let h=Math.min(a,d)-4,f=Math.max(a,d)+4,m=Math.min(r,u)-4,v=Math.max(r,u)+4;if(t>=h&&t<=f&&e>=m&&e<=v)return l}}return null}finalizeDrawing(){let t=this.pendingDrawing;if(this.pendingDrawing=null,!t)return;let e=t.p2||t.p1,n=this.geom,o=n&&Math.abs(n.xOf(e.index)-n.xOf(t.p1.index))>3?!0:Math.abs((e.price-t.p1.price)/(t.p1.price||1))>1e-6,l=t.type==="longpos"||t.type==="shortpos";if(!o&&!l){this.invalidateOverlay();return}if(l){let a=t.type==="longpos",r=t.p1.price,c=a?r-e.price:e.price-r,d=n?n.extent.max-n.extent.min:0,u=c>d*.015?c:Math.max(d*.08,Math.abs(r)*1e-5),h=a?r-u:r+u;t.levels={entry:r,stop:h,target:a?r+u*2:r-u*2};let f=t.p1.index,m=n?n.offset+n.count-1:f+Dt,v=D(Math.min(f+Dt,m-1),f+2,f+Dt);t.p2={index:v,price:h},t.settings={...sn,...t.settings||{}}}this.drawings.push(t),this.selectedId=t.id,this.emitDrawings(),this.setTool("cursor"),this.invalidate()}newDrawing(t,e){return{id:`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,type:t,p1:e,p2:{...e}}}positionLevels(t){if(t.levels&&Number.isFinite(t.levels.entry)&&Number.isFinite(t.levels.stop))return t.levels;let e=t.p1?.price,n=t.p2?.price;if(!Number.isFinite(e)||!Number.isFinite(n)||e===n)return null;let o=t.type==="longpos",l=Math.abs(e-n);return{entry:e,stop:n,target:o?e+l*2:e-l*2}}positionBounds(t,e){let n=t.p1.index,o=t.p2&&Number.isFinite(t.p2.index)?t.p2.index:n+Dt,l=o>n?o:n+Dt;return{startIndex:n,endIndex:l,left:e.xOf(n),right:e.xOf(l)}}positionSettings(t){return{...sn,...t?.settings||{}}}positionMetrics(t){let e=this.positionLevels(t);if(!e)return null;let n=this.positionSettings(t),o=t.type==="longpos",l=Math.abs(e.entry-e.stop),a=Math.max(0,Number(n.accountSize)||0)*(Math.max(0,Number(n.riskPercent)||0)/100),r=Math.max(1e-12,Number(n.lotSize)||1),c=l>0?Math.floor(a/l/r)*r:0,d=f=>(o?f-e.entry:e.entry-f)*c,u=l>0?Math.abs(e.target-e.entry)/l:0,h=Number.isFinite(this.lastPrice)?this.lastPrice:e.entry;return{levels:e,settings:n,long:o,qty:c,rr:u,pnlAt:d,pnl:d(h),riskMoney:a}}frvpSettings(t){let e=t?.settings||{},n={rows:24,valueArea:70,placement:"right",width:100,showPoc:!0,showValueArea:!0,showLabels:!0,showValues:!1,profileColor:"#4c9aff",pocColor:"#f0b90b",vaColor:"#8b93a7",...e};return e.showLabels===void 0&&e.showLevels!==void 0&&(n.showLabels=e.showLevels!==!1),n}fibLevels(t){let e=t?.settings?.levels;if(Array.isArray(e)){let n=e.map(Number).filter(o=>Number.isFinite(o)&&o>=0&&o<=1);if(n.length)return[...new Set(n)].sort((o,l)=>o-l)}return ti}getDrawing(t){return this.drawings.find(e=>e.id===t)||null}updateDrawing(t,e={}){let n=this.getDrawing(t);if(!n)return;let o=n.type==="longpos";if(e.settings&&(n.settings={...n.settings||{},...e.settings}),e.points&&typeof e.points=="object")for(let l of["p1","p2"]){let a=e.points[l];if(!a||!n[l])continue;let r=Number(a.price),c=Number(a.index);n[l]={...n[l],...Number.isFinite(r)?{price:r}:{},...Number.isFinite(c)?{index:c}:{}}}if(e.levels){let a={...this.positionLevels(n)||{entry:0,stop:0,target:0}};for(let r of["entry","stop","target"]){let c=Number(e.levels[r]);Number.isFinite(c)&&(a[r]=c)}o?(a.stop>=a.entry&&(a.stop=a.entry-Math.abs(a.entry-a.stop||a.entry*1e-4)),a.target<=a.entry&&(a.target=a.entry+Math.abs(a.target-a.entry||a.entry*2e-4))):(a.stop<=a.entry&&(a.stop=a.entry+Math.abs(a.stop-a.entry||a.entry*1e-4)),a.target>=a.entry&&(a.target=a.entry-Math.abs(a.entry-a.target||a.entry*2e-4))),n.levels=a,n.p1={...n.p1,price:a.entry},n.p2={...n.p2||n.p1,price:a.stop}}this.emitDrawings(),this.invalidate()}beginDrawingDrag(t,e){let n=this.geom;if(!n)return null;if(t.locked)return{drawingId:t.id,handle:"locked",originX:e.x,originY:e.y,start:this.pointFromPixel(e.x,e.y),origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="frvp"){let c=t.p2||t.p1,d=n.xOf(Math.min(t.p1.index,c.index)),u=n.xOf(Math.max(t.p1.index,c.index));return e.x<d-9||e.x>u+9?null:{drawingId:t.id,handle:e.x<=d+7?"left":e.x>=u-7?"right":"body",originX:e.x,originY:e.y,originIndex:Math.min(t.p1.index,c.index),originEnd:Math.max(t.p1.index,c.index),origin:null,moved:!1}}if(t.type!=="longpos"&&t.type!=="shortpos"){let c=this.pointFromPixel(e.x,e.y);if(!c)return null;let d={drawingId:t.id,handle:"body",originX:e.x,originY:e.y,start:c,origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="hline")return d.handle="price",d;let u=t.p2||t.p1,h=n.xOf(t.p1.index),f=n.toY(t.p1.price),m=n.xOf(u.index),v=n.toY(u.price),g=(y,b)=>Math.hypot(e.x-y,e.y-b)<=13;return t.type==="trendline"||t.type==="measure"?(g(h,f)?d.handle="p1":g(m,v)&&(d.handle="p2"),d):((t.type==="rect"||t.type==="fib")&&(g(h,f)?d.handle="p1":g(m,v)?d.handle="p2":g(m,f)?d.handle="ne":g(h,v)&&(d.handle="sw")),d)}let o=this.positionLevels(t);if(!o)return null;let l=this.positionBounds(t,n);if(e.x<l.left-9||e.x>l.right+9)return null;let a=c=>Math.abs(n.toY(c)-e.y)<=7,r=e.x<=l.left+7?"left":e.x>=l.right-7?"right":a(o.target)?"target":a(o.stop)?"stop":a(o.entry)?"entry":"body";return{drawingId:t.id,handle:r,originX:e.x,originY:e.y,originIndex:t.p1.index,originEnd:l.endIndex,origin:{...o},moved:!1}}dragDrawing(t,e){let n=this.dragging,o=this.getDrawing(n.drawingId);if(!o){this.dragging=null;return}if(o.locked)return;if(o.type==="frvp"){let y=t.x-n.originX;Math.abs(y)>2&&(n.moved=!0);let b=y/Math.max(1e-4,e.barWidth),x=2,M=n.originIndex,C=n.originEnd;n.handle==="body"?(M+=b,C+=b):n.handle==="left"?M=Math.min(M+b,C-x):n.handle==="right"&&(C=Math.max(C+b,M+x)),M=D(M,0,this.count-1),C=D(C,M+x,this.count-1),o.p1={...o.p1,index:M},o.p2={...o.p2||o.p1,index:C},this.invalidate();return}if(o.type!=="longpos"&&o.type!=="shortpos"){let y=n.origin;if(!y){this.dragging=null;return}let b=this.pointFromPixel(t.x,t.y);if(!b)return;let x=t.x-n.originX,M=t.y-n.originY;(Math.abs(x)>3||Math.abs(M)>3)&&(n.moved=!0);let C=b.index-n.start.index,k=b.price-n.start.price,L={...y.p1},w=y.p2?{...y.p2}:null;n.handle==="body"||n.handle==="price"?(n.handle==="body"&&(L.index+=C,w&&(w.index+=C)),L.price+=k,w&&(w.price+=k)):n.handle==="p1"?(L.index+=C,L.price+=k):n.handle==="p2"&&w?(w.index+=C,w.price+=k):n.handle==="ne"&&w?(w.index+=C,L.price+=k):n.handle==="sw"&&w&&(L.index+=C,w.price+=k);let N=this.count+60;o.p1={...o.p1,index:D(L.index,-20,N),price:L.price},o.p2&&w&&(o.p2={...o.p2,index:D(w.index,-20,N),price:w.price}),this.invalidate();return}if(!this.positionLevels(o)){this.dragging=null;return}let a=t.x-n.originX,r=t.y-n.originY;(Math.abs(a)>2||Math.abs(r)>2)&&(n.moved=!0);let c={...n.origin};if(!(n.handle==="left"||n.handle==="right")){let y=e.toPrice(t.y)-e.toPrice(n.originY);n.handle==="body"?(c.entry+=y,c.target+=y,c.stop+=y):c[n.handle]+=y}o.type==="longpos"?(c.stop=Math.min(c.stop,c.entry-Math.abs(c.entry)*1e-6),c.target=Math.max(c.target,c.entry+Math.abs(c.entry)*1e-6)):(c.stop=Math.max(c.stop,c.entry+Math.abs(c.entry)*1e-6),c.target=Math.min(c.target,c.entry-Math.abs(c.entry)*1e-6));let u=1,h=a/Math.max(1e-4,e.barWidth),f=n.originIndex??o.p1.index,m=n.originEnd??f+Dt;n.handle==="body"?(f+=h,m+=h):n.handle==="left"?f=Math.min(f+h,m-u):n.handle==="right"&&(m=Math.max(m+h,f+u));let v=D(f,-20,this.count+60),g=D(m,v+u,this.count+120);o.levels=c,o.p1={...o.p1,index:v,price:c.entry},o.p2={...o.p2||o.p1,index:g,price:c.stop},this.invalidate()}drawOverlay(){let t=this.octx;t.clearRect(0,0,this.width,this.height),!(!this.geom||!this.count)&&(this.drawLegend(t,this.geom),this.drawCrosshair(t,this.geom),this.pendingDrawing&&this.drawDrawingPreview(t,this.geom))}hoverIndex(t){if(!this.mouse.inside||this.mouse.x==null)return t.end-1;let e=D((this.mouse.x-t.layout.plotLeft)/t.layout.usableWidth,0,1);return D(Math.floor(t.offset+e*t.count),t.start,t.end-1)}drawLegend(t,e){this.legendHits=[];let n=this.mouse.inside&&this.mouse.y<e.layout.candleRect.y+e.layout.candleRect.h?this.hoverIndex(e):e.end-1;if(n<0)return;let o=n>0?this.close[n-1]:this.close[n],l=this.close[n]-o,a=o?l/o*100:0,r=l>=0?this.options.upColor:this.options.downColor;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let c=e.layout.plotLeft+8,d=e.layout.plotRight-6,u=c,h=e.layout.candleRect.y+14,f=(M,C=this.ui.base,k=8)=>{let L=t.measureText(M).width;u>c&&u+L>d&&(u=c,h+=14),t.fillStyle=C,t.fillText(M,u,h),u+=L+k},m=e.layout.usableWidth<520;f(`${this.meta.symbol||""} \xB7 ${this.meta.intervalLabel||this.meta.interval||""}`,this.ui.strong,6),!m&&this.meta.exchange&&f(`\xB7 ${this.meta.exchange}`,this.ui.muted,10);let v=this.meta.interval==="1d"||this.meta.interval==="1wk"||this.meta.interval==="1mo"?this.formatCached("dayYear",this.times[n]):this.formatCached("full",this.times[n]);m||f(v,this.ui.base,12),f(`O ${this.priceLabel(this.open[n])}`,this.ui.strong),f(`H ${this.priceLabel(this.high[n])}`,this.ui.strong),f(`L ${this.priceLabel(this.low[n])}`,this.ui.strong),f(`C ${this.priceLabel(this.close[n])}`,r);let g=l>=0?"+":"";f(`${g}${this.priceLabel(l)} (${g}${a.toFixed(2)}%)`,r,12);let y=h+16,b=[],x=this.legendHitAt(this.mouse.x,this.mouse.y);for(let M of this.indicators){if(M.pane==="separate")continue;let C=e.layout.plotLeft+8,k=C;M.name&&(t.fillStyle=this.ui.strong,t.fillText(M.name,k,y),k+=t.measureText(M.name).width+10);for(let L of M.plots){if(L.type==="histogram")continue;let w=L.values[n],N=w==null?"\u2014":this.priceLabel(w);t.fillStyle=L.color,t.fillText(L.title,k,y),k+=t.measureText(L.title).width+5,t.fillStyle=this.ui.strong,t.fillText(N,k,y),k+=t.measureText(N).width+12}M.id&&(b.push({id:M.id,x:C-4,y:y-8,w:Math.max(48,k-C),h:15}),x&&x.id===M.id&&(t.strokeStyle="#2962ff",t.lineWidth=1,t.beginPath(),t.moveTo(C,Math.round(y)+5.5),t.lineTo(Math.max(C+12,k-6),Math.round(y)+5.5),t.stroke())),y+=15}for(let M=0;M<e.layout.separate.length;M++){let C=e.layout.separate[M],k=e.layout.separateRect[M],L=D(Number.isFinite(C.precision)?C.precision:2,0,8),w=k.x+8,N=k.y+11,$=w;C.name&&(t.fillStyle=this.ui.strong,t.fillText(C.name,w,N),w+=t.measureText(C.name).width+10);for(let z of C.plots){let S=z.values[n],T=S==null?"\u2014":this.priceLabel(S,L);t.fillStyle=z.color,t.fillText(z.title,w,N),w+=t.measureText(z.title).width+5,t.fillStyle=this.ui.strong,t.fillText(T,w,N),w+=t.measureText(T).width+12}C.id&&b.push({id:C.id,x:$-4,y:N-8,w:Math.max(48,w-$),h:15})}this.legendHits=b}legendHitAt(t,e){if(t==null||e==null||!this.legendHits.length)return null;for(let n of this.legendHits)if(t>=n.x&&t<=n.x+n.w&&e>=n.y&&e<=n.y+n.h)return n;return null}drawCrosshair(t,e){if(!this.mouse.inside||this.mouse.x==null||this.mouse.y==null)return;let{x:n,y:o}=this.mouse,{layout:l}=e;if(n<l.plotLeft||n>l.plotRight||o<l.padTop||o>this.lastPaneBottom(l))return;let a=this.hoverIndex(e),r=Math.round(e.xOf(a))+.5;t.save(),t.strokeStyle=ae.crosshair,t.globalAlpha=.7,t.setLineDash([4,4]),t.lineWidth=1,t.beginPath(),t.moveTo(r,l.padTop),t.lineTo(r,this.lastPaneBottom(l)),t.stroke(),t.beginPath(),t.moveTo(l.plotLeft,Math.round(o)+.5),t.lineTo(l.plotRight,Math.round(o)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let c=this.isIntraday()||this.meta.interval==="1d"?this.formatCached("full",this.times[a]):this.formatCached("dayYear",this.times[a]);t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let d=t.measureText(c).width+14,u=D(r-d/2,l.plotLeft,l.plotRight-d);t.fillStyle=ae.badge,t.fillRect(u,this.height-l.padBottom+1,d,l.padBottom-2),t.fillStyle=this.ui.strong,t.textAlign="center",t.textBaseline="middle",t.fillText(c,u+d/2,this.height-l.padBottom/2);let h="";if(o<=l.candleRect.y+l.candleRect.h)h=this.priceLabel(e.toPrice(o));else if(l.volumeRect.h&&o<=l.volumeRect.y+l.volumeRect.h){let f=(l.volumeRect.y+l.volumeRect.h-o)/l.volumeRect.h;h=dn(Math.max(0,f)*e.volumeMax)}else for(let f=0;f<l.separateRect.length;f++){let m=l.separateRect[f];if(o<m.y||o>m.y+m.h)continue;let v=l.separate[f],g=e.paneExtents?.[f]||this.paneExtent(v),y=this.axisScale(g,m.y,m.h),b=Number.isFinite(v.precision)?v.precision:2;h=this.priceLabel(y.toPrice(o),b);break}if(h){let f=Math.min(l.padRight-2,Math.max(44,t.measureText(h).width+12));t.fillStyle=ae.badge,t.fillRect(l.plotRight+1,o-9,f,18),t.fillStyle=this.ui.strong,t.textAlign="center",t.fillText(h,l.plotRight+1+f/2,o)}t.restore()}drawDrawingPreview(t,e){let n={...this.pendingDrawing,id:"preview"};t.save(),t.globalAlpha=.9,this.drawDrawing(t,n,e,!1),t.restore()}bindEvents(){this.canvas.addEventListener("pointerdown",t=>this.onPointerDown(t)),window.addEventListener("pointermove",t=>this.onPointerMove(t)),window.addEventListener("pointerup",t=>this.onPointerUp(t)),window.addEventListener("pointercancel",t=>this.onPointerUp(t)),this.canvas.addEventListener("wheel",t=>this.onWheel(t),{passive:!1}),this.canvas.addEventListener("dblclick",t=>{let e=this.geom,n=this.mousePoint(t);if(e&&n.x>e.layout.plotRight&&n.y>=e.layout.candleRect.y&&n.y<=e.layout.candleRect.y+e.layout.candleRect.h){this.resetPriceScale();return}this.resetView()}),this.canvas.addEventListener("pointerleave",()=>{this.panning||this.axisDrag||this.timeDrag||this.dragging||this.pendingDrawing||(this.mouse.inside=!1,this.invalidateOverlay())})}mousePoint(t){let e=this.canvas.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY-e.top}}onPointerDown(t){if(t.pointerType==="mouse"&&t.button!==0)return;let e=this.geom;if(!e)return;let n=this.mousePoint(t);if(this.stopMomentum(),t.pointerType==="touch"){if(t.preventDefault(),this.pointers.set(t.pointerId,n),this.pointers.size===2){this.beginPinch();return}if(this.pointers.size>2)return}else try{this.canvas.setPointerCapture?.(t.pointerId)}catch{}let{layout:o}=e;if(n.x>o.plotRight){if(n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){let r=this.manualScale||e.extent;this.axisDrag={pointerId:t.pointerId,startY:n.y,top:o.candleRect.y,startMin:r.min,startMax:r.max,anchor:e.toPrice(n.y)},this.canvas.style.cursor="ns-resize"}return}if(n.y>this.lastPaneBottom(o)){if(n.x<o.plotLeft)return;let{offset:r,count:c}=this.visible(),d=D((n.x-o.plotLeft)/Math.max(1,o.usableWidth),0,1);this.timeDrag={pointerId:t.pointerId,startX:n.x,startCount:c,anchor:r+d*c},this.canvas.style.cursor="ew-resize";return}if(n.x<o.plotLeft||n.y<o.padTop)return;if(this.tool==="eraser"){let r=this.hitTestDrawing(n.x,n.y);r&&!r.locked&&(this.drawings=this.drawings.filter(c=>c.id!==r.id),this.emitDrawings(),this.invalidate());return}if(ei.has(this.tool)&&this.tool!=="eraser"){let r=this.pointFromPixel(n.x,n.y);if(!r)return;if(this.tool==="hline"){let c=this.newDrawing("hline",r);c.p2=null,this.drawings.push(c),this.emitDrawings(),this.setTool("cursor"),this.invalidate();return}this.pendingDrawing=this.newDrawing(this.tool,r),this.invalidateOverlay();return}let l=this.legendHitAt(n.x,n.y);if(l){this.onLegendClick?.(l.id);return}let a=this.hitTestDrawing(n.x,n.y);if(this.selectedId=a?a.id:null,a){this.dragging=this.beginDrawingDrag(a,n),this.invalidate();return}this.beginPan(t.pointerId,n)}beginPan(t,e){let n=this.geom;if(!n)return;let o=this.manualScale||n.extent,l=typeof performance<"u"?performance.now():Date.now();this.panning={pointerId:t,startX:e.x,startY:e.y,lastX:e.x,lastY:e.y,lastT:l,vx:0,vy:0,startOffset:this.view.offset,startMin:o.min,startMax:o.max,count:this.view.count,axisHeight:Math.max(1,n.layout.candleRect.h),plotsWidth:Math.max(1,n.layout.usableWidth)},this.canvas.style.cursor="grabbing"}startMomentum(){let t=this.panning;if(!t||Math.hypot(t.vx,t.vy)<.12)return;let e={vx:t.vx,vy:t.vy};this.momentum=e;let n=()=>{if(this.momentum!==e)return;let o=this.geom,{count:l}=this.visible(),a=o?Math.max(1,o.layout.usableWidth):t.plotsWidth,r=o?Math.max(1,o.layout.candleRect.h):t.axisHeight;this.view.offset=this.clampOffset(this.view.offset-e.vx*16/a*l,l);let c=this.manualScale||(o?o.extent:null),d=e.vy*16;if(c&&Math.abs(d)>.2){let u=d/r*(c.max-c.min);this.manualScale={min:c.min+u,max:c.max+u}}if(this.invalidate(),e.vx*=.92,e.vy*=.92,Math.abs(e.vx)<.02&&Math.abs(e.vy)<.02){this.momentum=null;return}this.raf(n)};this.raf(n)}stopMomentum(){this.momentum=null}onPointerMove(t){let e=this.mousePoint(t);if(t.pointerType==="touch"&&(this.pointers.has(t.pointerId)&&this.pointers.set(t.pointerId,e),this.pinch)){t.preventDefault(),this.updatePinch();return}this.mouse.x=e.x,this.mouse.y=e.y,this.mouse.inside=e.x>=0&&e.y>=0&&e.x<=this.width&&e.y<=this.height;let n=this.geom;if(this.axisDrag&&n){let o=this.axisDrag,l=e.y-o.startY,a=o.startMax-o.startMin,r=D((o.startY-o.top)/Math.max(1,n.layout.candleRect.h),0,1),c=Math.exp(D(l,-800,800)*.004),d=Math.max(a*c,Math.abs(a)*1e-4,1e-9);this.manualScale={min:o.anchor-(1-r)*d,max:o.anchor+r*d},this.invalidate();return}if(this.timeDrag&&n){let o=this.timeDrag,l=e.x-o.startX,a=Math.exp(D(l,-800,800)*.004),r=D(o.startCount/a,rt,Math.max(rt,this.count)),c=D((o.startX-n.layout.plotLeft)/Math.max(1,n.layout.usableWidth),0,1);this.view.count=r,this.view.offset=this.clampOffset(o.anchor-c*r,r),this.invalidate();return}if(this.dragging&&n){this.dragDrawing(e,n);return}if(this.pendingDrawing&&n){let o=this.pointFromPixel(e.x,e.y);o&&(this.pendingDrawing.p2=o),this.invalidateOverlay();return}if(this.panning&&n){let o=this.panning,l=e.x-o.startX,a=e.y-o.startY,r=typeof performance<"u"?performance.now():Date.now(),c=Math.max(1,r-o.lastT);o.vx=o.vx*.65+(e.x-o.lastX)/c*.35,o.vy=o.vy*.65+(e.y-o.lastY)/c*.35,o.lastX=e.x,o.lastY=e.y,o.lastT=r;let d=l/o.plotsWidth*o.count;if(this.view.offset=this.clampOffset(o.startOffset-d,o.count),Math.abs(a)>=1){let u=o.startMax-o.startMin,h=a/o.axisHeight*u;this.manualScale={min:o.startMin+h,max:o.startMax+h}}this.invalidate();return}if(n){let o=e.x>n.layout.plotRight&&e.y>=n.layout.candleRect.y&&e.y<=n.layout.candleRect.y+n.layout.candleRect.h,l=e.x>=n.layout.plotLeft&&e.y>this.lastPaneBottom(n.layout),a=this.tool==="cursor"&&!o&&!l&&this.hitTestDrawing(e.x,e.y);this.canvas.style.cursor=this.legendHitAt(e.x,e.y)?"pointer":o?"ns-resize":l?"ew-resize":a?"move":this.tool==="cursor"?"crosshair":"copy"}this.invalidateOverlay()}onPointerUp(t){if(t.pointerType==="touch"&&(this.pointers.delete(t.pointerId),this.pinch)){this.pinch=null;let e=[...this.pointers.entries()][0];if(e){this.beginPan(e[0],e[1]);return}}try{this.canvas.hasPointerCapture?.(t.pointerId)&&this.canvas.releasePointerCapture(t.pointerId)}catch{}if(this.axisDrag){this.axisDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.timeDrag){this.timeDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.pendingDrawing){this.finalizeDrawing();return}if(this.dragging){let e=this.dragging;this.dragging=null,e.moved?this.emitDrawings():this.onDrawingClick?.(e.drawingId),this.invalidate();return}this.panning&&(this.startMomentum(),this.panning=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy")}beginPinch(){let t=[...this.pointers.values()];if(t.length<2)return;let e=this.geom;this.panning=null,this.axisDrag=null,this.timeDrag=null,this.dragging=null,this.pendingDrawing=null;let[n,o]=t,l={x:(n.x+o.x)/2,y:(n.y+o.y)/2},{offset:a,count:r}=this.visible(),c=this.manualScale||(e?e.extent:null),d=e?D((l.x-e.layout.plotLeft)/Math.max(1,e.layout.usableWidth),0,1):.5,u=e?D((l.y-e.layout.candleRect.y)/Math.max(1,e.layout.candleRect.h),0,1):.5;this.pinch={startDx:Math.max(1,Math.abs(n.x-o.x)),startDy:Math.max(1,Math.abs(n.y-o.y)),startCount:r,anchor:a+d*r,ratio:d,startScale:c?{min:c.min,max:c.max}:null,priceRatio:u,priceAnchor:c?c.max-u*(c.max-c.min):null}}updatePinch(){let t=[...this.pointers.values()];if(t.length<2||!this.pinch)return;let[e,n]=t,o=Math.max(1,Math.abs(e.x-n.x)),l=Math.max(1,Math.abs(e.y-n.y)),a=this.pinch,r=this.count,c=this.geom,d={x:(e.x+n.x)/2,y:(e.y+n.y)/2},u=c?D((d.x-c.layout.plotLeft)/Math.max(1,c.layout.usableWidth),0,1):a.ratio;if(r){let h=D(a.startCount*(a.startDx/o),rt,r);this.view.count=h,this.view.offset=this.clampOffset(a.anchor-u*h,h)}if(a.startScale&&Number.isFinite(a.priceAnchor)&&c){let h=a.startScale.max-a.startScale.min,f=Math.max(h*(a.startDy/l),Math.abs(h)*1e-4,1e-9),m=D((d.y-c.layout.candleRect.y)/Math.max(1,c.layout.candleRect.h),0,1);this.manualScale={min:a.priceAnchor-(1-m)*f,max:a.priceAnchor+m*f}}this.invalidate()}onWheel(t){let e=this.geom;if(!e)return;let n=this.mousePoint(t),{layout:o}=e;if(t.shiftKey&&n.x>=o.plotLeft&&n.x<=o.plotRight&&n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){t.preventDefault();let m=this.manualScale||e.extent,v=m.max-m.min,g=D((n.y-o.candleRect.y)/Math.max(1,o.candleRect.h),0,1),y=m.max-g*v,b=t.deltaMode===1?t.deltaY*16:t.deltaY||t.deltaX,x=Math.exp(b*.0016),M=Math.max(v*x,Math.abs(v)*1e-4,1e-9);this.manualScale={min:y-(1-g)*M,max:y+g*M},this.invalidate();return}if(n.x>o.plotRight){if(n.y<o.candleRect.y||n.y>o.candleRect.y+o.candleRect.h)return;t.preventDefault();let m=this.manualScale||e.extent,v=m.max-m.min,g=(m.min+m.max)/2,y=t.deltaMode===1?t.deltaY*16:t.deltaY,b=Math.exp(y*.0016),x=Math.max(v*b,Math.abs(v)*1e-4,1e-9);this.manualScale={min:g-x/2,max:g+x/2},this.invalidate();return}if(n.x<o.plotLeft)return;t.preventDefault();let l=this.count,{offset:a,count:r}=this.visible(),c=t.deltaMode===1?t.deltaY*16:t.deltaY,d=Math.exp(c*.0016),u=D(r*d,rt,l),h=D((n.x-e.layout.plotLeft)/e.layout.usableWidth,0,1),f=a+h*r;this.view.count=u,this.view.offset=this.clampOffset(f-h*u,u),this.invalidate()}zoomBy(t){let e=this.count;if(!e)return;let{offset:n,count:o}=this.visible(),l=n+o/2,a=D(o*t,rt,e);this.view.count=a,this.view.offset=this.clampOffset(l-a/2,a),this.invalidate()}scrollBy(t){if(!this.count)return;let{offset:n,count:o}=this.visible(),l=Math.max(1,Math.round(o*.25));this.view.offset=this.clampOffset(n+t*l,o),this.invalidate()}snapshot(){return this.canvas.toDataURL("image/png")}};var he={};Qn(he,{add:()=>mi,adx:()=>We,atr:()=>ue,bbands:()=>si,change:()=>ai,crossover:()=>pi,crossunder:()=>fi,donchian:()=>ui,ema:()=>Pt,highest:()=>$e,last:()=>vi,lowest:()=>Be,macd:()=>Fe,multiply:()=>bi,obv:()=>di,rma:()=>gt,roc:()=>li,rsi:()=>ze,scale:()=>yi,sma:()=>bt,stdev:()=>un,stochastic:()=>Oe,subtract:()=>gi,supertrend:()=>hi,trueRange:()=>hn,vwap:()=>ri,wma:()=>ci});function bt(i,t){let e=new Array(i.length).fill(null),n=[],o=0;for(let l=0;l<i.length;l++){let a=i[l];if(a==null||!Number.isFinite(a)){n.length=0,o=0;continue}n.push(a),o+=a,n.length>t&&(o-=n.shift()),n.length===t&&(e[l]=o/t)}return e}function Pt(i,t){let e=new Array(i.length).fill(null),n=2/(t+1),o=[],l=null;for(let a=0;a<i.length;a++){let r=i[a];if(!(r==null||!Number.isFinite(r))){if(l==null){o.push(r),o.length===t&&(l=o.reduce((c,d)=>c+d,0)/t,e[a]=l);continue}l=r*n+l*(1-n),e[a]=l}}return e}function gt(i,t){let e=new Array(i.length).fill(null),n=1/t,o=[],l=null;for(let a=0;a<i.length;a++){let r=i[a];if(!(r==null||!Number.isFinite(r))){if(l==null){o.push(r),o.length===t&&(l=o.reduce((c,d)=>c+d,0)/t,e[a]=l);continue}l=r*n+l*(1-n),e[a]=l}}return e}function ze(i,t=14){let e=new Array(i.length).fill(null),n=new Array(i.length).fill(null);for(let a=1;a<i.length;a++){let r=i[a-1],c=i[a];if(r==null||c==null)continue;let d=c-r;e[a]=Math.max(d,0),n[a]=Math.max(-d,0)}let o=gt(e,t),l=gt(n,t);return o.map((a,r)=>{let c=l[r];return a==null||c==null?null:c===0?100:100-100/(1+a/c)})}function un(i,t,e=!0){let n=new Array(i.length).fill(null),o=[],l=0,a=0;for(let r=0;r<i.length;r++){let c=i[r];if(c==null||!Number.isFinite(c)){o.length=0,l=0,a=0;continue}if(o.push(c),l+=c,a+=c*c,o.length>t){let d=o.shift();l-=d,a-=d*d}if(o.length===t){let d=l/t,u=a/t-d*d,h=e?t:t-1,f=u*(t/h);n[r]=Math.sqrt(Math.max(f,0))}}return n}function si(i,t=20,e=2){let n=bt(i,t),o=un(i,t);return{basis:n,upper:n.map((l,a)=>l==null?null:l+e*o[a]),lower:n.map((l,a)=>l==null?null:l-e*o[a])}}function Fe(i,t=12,e=26,n=9){let o=Pt(i,t),l=Pt(i,e),a=o.map((d,u)=>d==null||l[u]==null?null:d-l[u]),r=Pt(a,n),c=a.map((d,u)=>d==null||r[u]==null?null:d-r[u]);return{line:a,signal:r,histogram:c}}function hn(i,t,e){let n=new Array(e.length).fill(null);for(let o=0;o<e.length;o++)if(!(i[o]==null||t[o]==null||e[o]==null)){if(o===0||e[o-1]==null){n[o]=i[o]-t[o];continue}n[o]=Math.max(i[o]-t[o],Math.abs(i[o]-e[o-1]),Math.abs(t[o]-e[o-1]))}return n}function ue(i,t,e,n=14){return gt(hn(i,t,e),n)}function $e(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let l=i[o];if(l==null){n=[];continue}n.push(l),n.length>t&&n.shift(),e[o]=Math.max(...n)}return e}function Be(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let l=i[o];if(l==null){n=[];continue}n.push(l),n.length>t&&n.shift(),e[o]=Math.min(...n)}return e}function ai(i,t=1){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null?null:e-o})}function li(i,t=9){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null||o===0?null:(e-o)/o*100})}function ri(i,t,e,n){let o=new Array(e.length).fill(null),l=0,a=0;for(let r=0;r<e.length;r++){if(i[r]==null||t[r]==null||e[r]==null)continue;let c=(i[r]+t[r]+e[r])/3;l+=c*(n[r]||0),a+=n[r]||0,a>0&&(o[r]=l/a)}return o}function Oe(i,t,e,n=14,o=3,l=3){let a=$e(i,n),r=Be(t,n),c=e.map((h,f)=>{if(h==null||a[f]==null||r[f]==null)return null;let m=a[f]-r[f];return m===0?50:(h-r[f])/m*100}),d=bt(c,o),u=bt(d,l);return{k:d,d:u}}function ci(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let l=i[o];if(l==null||!Number.isFinite(l)){n.length=0;continue}if(n.push(l),n.length>t&&n.shift(),n.length===t){let a=0,r=0;for(let c=0;c<t;c++)a+=n[c]*(c+1),r+=c+1;e[o]=a/r}}return e}function di(i,t){let e=new Array(i.length).fill(null),n=0;for(let o=0;o<i.length;o++)if(i[o]!=null){if(o>0&&i[o-1]!=null){let l=i[o]-i[o-1];l>0?n+=t[o]||0:l<0&&(n-=t[o]||0)}e[o]=n}return e}function We(i,t,e,n=14){let o=e.length,l=new Array(o).fill(null),a=new Array(o).fill(null),r=new Array(o).fill(null);for(let g=1;g<o;g++){if(i[g]==null||t[g]==null||e[g]==null)continue;let y=i[g]-i[g-1],b=t[g-1]-t[g];l[g]=y>b&&y>0?y:0,a[g]=b>y&&b>0?b:0,r[g]=Math.max(i[g]-t[g],Math.abs(i[g]-e[g-1]),Math.abs(t[g]-e[g-1]))}let c=gt(r,n),d=gt(l,n),u=gt(a,n),h=(g,y)=>g==null||c[y]==null||c[y]===0?null:100*g/c[y],f=d.map((g,y)=>h(g,y)),m=u.map((g,y)=>h(g,y)),v=f.map((g,y)=>{let b=m[y];return g==null||b==null||g+b===0?null:100*Math.abs(g-b)/(g+b)});return{adx:gt(v,n),plusDI:f,minusDI:m}}function ui(i,t,e=20){let n=$e(i,e),o=Be(t,e),l=n.map((a,r)=>a==null||o[r]==null?null:(a+o[r])/2);return{upper:n,middle:l,lower:o}}function hi(i,t,e,n=3,o=10){let l=e.length,a=ue(i,t,e,o),r=new Array(l).fill(null),c=new Array(l).fill(null),d=new Array(l).fill(null),u=new Array(l).fill(null);for(let h=0;h<l;h++){if(a[h]==null||i[h]==null||t[h]==null||e[h]==null)continue;let f=(i[h]+t[h])/2,m=f+n*a[h],v=f-n*a[h];h===0||r[h-1]==null||c[h-1]==null?(r[h]=m,c[h]=v,u[h]=1):(r[h]=m<r[h-1]||e[h-1]>r[h-1]?m:r[h-1],c[h]=v>c[h-1]||e[h-1]<c[h-1]?v:c[h-1],e[h]>r[h-1]?u[h]=1:e[h]<c[h-1]?u[h]=-1:u[h]=u[h-1]??1),d[h]=u[h]===1?c[h]:r[h]}return{line:d,upper:r,lower:c,direction:u}}function pi(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],l=t[n-1],a=t[n];return e==null||o==null||l==null||a==null?!1:o<=l&&e>a})}function fi(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],l=t[n-1],a=t[n];return e==null||o==null||l==null||a==null?!1:o>=l&&e<a})}function mi(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e+t[n])}function gi(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e-t[n])}function bi(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e*t[n])}function yi(i,t){return i.map(e=>e==null?null:e*t)}function vi(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}var pn=["#4c9aff","#f2c14e","#a78bfa","#22c3e6","#ff9f43","#26a69a","#ef5350"];function wi(i){if(!Array.isArray(i)&&!ArrayBuffer.isView(i))throw new Error("plot() expects an array of numbers (one per candle).");let t=new Array(i.length);for(let e=0;e<i.length;e++){let n=i[e];t[e]=typeof n=="number"&&Number.isFinite(n)?n:null}return t}function jt(i,t,e={},n={}){let o=[],l=[],a=[],r=[],c=[],d=[],u=[],h=i.pane==="separate"?"separate":"overlay",f=null,m=0,v=t.close.length,g=(S={})=>{S.pane&&(h=S.pane==="separate"?"separate":"overlay"),Number.isFinite(S.precision)&&(f=S.precision)},y=(S,T,A={})=>{m+=1,o.push({type:S,values:wi(T),title:A.title||S,color:A.color||pn[o.length%pn.length],colorUp:A.colorUp||"#26a69a",colorDown:A.colorDown||"#ef5350",width:Number.isFinite(A.width)?A.width:1.5,dash:Array.isArray(A.dash)?A.dash:null})},b=(S,T)=>y("line",S,T),x=(S,T)=>y("area",S,T),M=(S,T)=>y("histogram",S,T),C=(S,T={})=>{typeof S=="number"&&Number.isFinite(S)&&l.push({value:S,color:T.color||"#5c6270",dash:[4,4]})},k=S=>{for(let T of S||[])T&&typeof T=="object"?C(T.value,T):C(T)},L=(S,T,A,B,O={})=>{m+=1,[S,T,A,B].every(H=>Number.isFinite(Number(H)))&&c.push({x1:Number(S),x2:Number(T),top:Number(A),bottom:Number(B),color:O.color||"#2962ff",opacity:Number.isFinite(O.opacity)?O.opacity:.15,border:O.border||null,borderOpacity:Number.isFinite(O.borderOpacity)?O.borderOpacity:.8,borderWidth:Number.isFinite(O.borderWidth)?O.borderWidth:1})},w=(S,T,A,B,O={})=>{m+=1,[S,T,A,B].every(H=>Number.isFinite(Number(H)))&&d.push({x1:Number(S),y1:Number(T),x2:Number(A),y2:Number(B),color:O.color||"#787b86",width:Number.isFinite(O.width)?O.width:1,dash:Array.isArray(O.dash)?O.dash:null})},N=(S,T,A={})=>{m+=1,!(!Number.isFinite(Number(S))||!Number.isFinite(Number(T)))&&u.push({x:Number(S),y:Number(T),text:A.text==null?"":String(A.text),color:A.color||"#dfe4ee",align:A.align==="left"?"left":A.align==="center"?"center":"right",size:Number.isFinite(A.size)?A.size:10,background:A.background||null})},$=(S,T={})=>{m+=1;let A=Number(S);!Number.isInteger(A)||A<0||A>=v||a.push({index:A,price:Number.isFinite(T.price)?T.price:null,text:T.text==null?"":String(T.text),color:T.color||"#f2c14e",position:T.position==="below"?"below":"above"})},z={number(S,T){r.some(B=>B.label===S)||r.push({label:S,type:"number",default:T});let A=e[S];return A!=null&&A!==""&&Number.isFinite(Number(A))?Number(A):T},bool(S,T){r.some(B=>B.label===S)||r.push({label:S,type:"bool",default:!!T});let A=e[S];return A==null||A===""?!!T:A===!0||A==="true"||A===1},string(S,T){r.some(B=>B.label===S)||r.push({label:S,type:"string",default:String(T??"")});let A=e[S];return A==null?T:String(A)}};try{new Function("candles","ta","input","plot","area","histogram","levels","hline","indicator","marker","box","seg","label","ctx",i.code)(t,he,z,b,x,M,k,C,g,$,L,w,N,n||{})}catch(S){return{ok:!1,error:S&&S.message?S.message:String(S)}}if(!m&&!i.allowEmpty)return{ok:!1,error:"The script produced no output. Call plot(), area(), histogram(), marker() or box()."};for(let S of o)S.values=S.values.slice(0,v);return{ok:!0,pane:h,plots:o,levels:l,markers:a,boxes:c,lines:d,labels:u,precision:f,inputs:r,name:i.name}}var He=`// Scripting API ------------------------------------------------------------
//   candles  { time, open, high, low, close, volume } - arrays, one per bar
//   ta       sma, ema, wma, rma, rsi, stdev, bbands, macd, atr, adx, obv,
//            highest, lowest, donchian, supertrend, vwap, stochastic, roc,
//            change, crossover, crossunder, add, subtract, multiply, scale
//   input.number(label, default) / input.bool(...) / input.string(...)
//   plot(values, { title, color, width })  area(values, {...})
//   histogram(values, { title, colorUp, colorDown })
//   levels([30, 70])  hline(value, { color })
//   marker(barIndex, { text, color, position: 'above' | 'below', price })
//   box(x1, x2, top, bottom, { color, opacity, border })
//   seg(x1, y1, x2, y2, { color, dash, width })  label(barIndex, price, { text, color, align })
//   ctx.meta / ctx.precision  - symbol metadata and the chart's tick size
//   indicator({ pane: 'overlay' | 'separate', precision: 2 })
// Values must be null while there is not enough history to calculate them.

indicator({ pane: 'overlay' })

const length = input.number('Length', 20)
const trend = ta.ema(candles.close, length)

plot(trend, { title: \`EMA \${length}\`, color: '#22c3e6', width: 2 })
`,yt=`
function luxPivots(length, rightLength) {
  const n = candles.high.length
  const len = Math.max(1, Math.round(length))
  const right = rightLength == null ? len : Math.max(1, Math.round(rightLength))
  const highs = []
  const lows = []
  for (let i = len; i < n - right; i++) {
    let isHigh = true
    let isLow = true
    for (let j = i - len; j <= i + right; j++) {
      if (j === i) continue
      if (candles.high[j] >= candles.high[i]) isHigh = false
      if (candles.low[j] <= candles.low[i]) isLow = false
      if (!isHigh && !isLow) break
    }
    if (isHigh) highs.push({ index: i, at: i + right, price: candles.high[i] })
    if (isLow) lows.push({ index: i, at: i + right, price: candles.low[i] })
  }
  return { highs, lows }
}

function luxAtr(length) {
  const n = candles.close.length
  let total = 0
  let count = 0
  for (let i = Math.max(1, n - length); i < n; i++) {
    const prev = candles.close[i - 1]
    total += Math.max(candles.high[i] - candles.low[i], Math.abs(candles.high[i] - prev), Math.abs(candles.low[i] - prev))
    count++
  }
  return count ? total / count : 0
}

function luxStructure(length) {
  const n = candles.close.length
  const len = Math.max(1, Math.round(length))
  const pivots = luxPivots(len)
  const events = []
  let lastHigh = null
  let lastLow = null
  let trend = 0
  let hi = 0
  let lo = 0
  for (let i = len + 1; i < n; i++) {
    while (hi < pivots.highs.length && pivots.highs[hi].at <= i) {
      lastHigh = pivots.highs[hi]
      hi++
    }
    while (lo < pivots.lows.length && pivots.lows[lo].at <= i) {
      lastLow = pivots.lows[lo]
      lo++
    }
    if (lastHigh && !lastHigh.broken && candles.close[i] > lastHigh.price) {
      events.push({ type: 'bull', index: i, level: lastHigh.price, pivotIndex: lastHigh.index, choch: trend < 0 })
      lastHigh.broken = true
      trend = 1
    }
    if (lastLow && !lastLow.broken && candles.close[i] < lastLow.price) {
      events.push({ type: 'bear', index: i, level: lastLow.price, pivotIndex: lastLow.index, choch: trend > 0 })
      lastLow.broken = true
      trend = -1
    }
  }
  return { pivots, events }
}

function luxOrderBlocks(events, maxBlocks, projection) {
  const found = []
  // Every block projects the same distance from its origin bar, so the boxes
  // read as one consistent set instead of some long and some stubby.
  const span = Math.max(4, Math.round(projection || 60))
  const recent = events.slice(-Math.max(6, Math.round(maxBlocks) * 2))
  for (const event of recent) {
    let left = -1
    const from = Math.max(0, event.index - 40)
    for (let j = event.index - 1; j >= from; j--) {
      const opposite = event.type === 'bull' ? candles.close[j] < candles.open[j] : candles.close[j] > candles.open[j]
      if (opposite) { left = j; break }
    }
    if (left < 0) continue
    const top = candles.high[left]
    const bottom = candles.low[left]
    let end = left + span
    let mitigated = false
    for (let j = left + 1; j < candles.close.length; j++) {
      const broken = event.type === 'bull' ? candles.close[j] < bottom : candles.close[j] > top
      if (broken) { end = Math.min(j, left + span); mitigated = true; break }
    }
    if (end <= left) end = left + 2
    found.push({ type: event.type, left, top, bottom, end, mitigated })
  }
  return found.slice(-maxBlocks)
}

function luxFvgs(maxGaps, extend) {
  const gaps = []
  const n = candles.close.length
  for (let i = 2; i < n; i++) {
    if (candles.low[i] > candles.high[i - 2]) {
      gaps.push({ bull: true, left: i - 2, index: i, top: candles.low[i], bottom: candles.high[i - 2] })
    }
    if (candles.high[i] < candles.low[i - 2]) {
      gaps.push({ bull: false, left: i - 2, index: i, top: candles.low[i - 2], bottom: candles.high[i] })
    }
  }
  const kept = gaps.slice(-Math.max(1, Math.round(maxGaps)))
  for (const gap of kept) {
    gap.end = n - 1 + extend
    for (let j = gap.index + 1; j < n; j++) {
      const filled = gap.bull ? candles.close[j] < gap.bottom : candles.close[j] > gap.top
      if (filled) { gap.end = j; break }
    }
  }
  return kept
}

function luxEqhl(pivots, tolerance, maxPairs) {
  const pairs = []
  let prevHigh = null
  let prevLow = null
  for (const pivot of pivots.highs) {
    if (prevHigh && pivot.index - prevHigh.index <= 120 && Math.abs(pivot.price - prevHigh.price) <= tolerance) {
      pairs.push({ bull: false, a: prevHigh, b: pivot })
    }
    prevHigh = pivot
  }
  for (const pivot of pivots.lows) {
    if (prevLow && pivot.index - prevLow.index <= 120 && Math.abs(pivot.price - prevLow.price) <= tolerance) {
      pairs.push({ bull: true, a: prevLow, b: pivot })
    }
    prevLow = pivot
  }
  return pairs.slice(-maxPairs)
}
`,vt=[{id:"builtin:volume",name:"Volume",short:"VOL",pane:"separate",code:`indicator({ pane: 'separate', precision: 0 })
histogram(candles.volume, { title: 'Volume', colorUp: '#26a69a', colorDown: '#ef5350' })
`},{id:"builtin:sma",name:"Simple Moving Average",short:"SMA",pane:"overlay",code:`indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.sma(candles.close, length), {
  title: 'SMA ' + length,
  color: '#f2c14e',
  width: 2,
})
`},{id:"builtin:ema",name:"Exponential Moving Average",short:"EMA",pane:"overlay",code:`indicator({ pane: 'overlay' })
const length = input.number('Length', 50)
plot(ta.ema(candles.close, length), {
  title: 'EMA ' + length,
  color: '#4c9aff',
  width: 2,
})
`},{id:"builtin:wma",name:"Weighted Moving Average",short:"WMA",pane:"overlay",code:`indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
plot(ta.wma(candles.close, length), {
  title: 'WMA ' + length,
  color: '#a78bfa',
  width: 2,
})
`},{id:"builtin:bbands",name:"Bollinger Bands",short:"BB",pane:"overlay",code:`indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const mult = input.number('Std Dev', 2)
const bands = ta.bbands(candles.close, length, mult)

plot(bands.upper, { title: 'Upper', color: '#7a5cff', width: 1.2 })
plot(bands.basis, { title: 'Basis', color: '#aab2c5', width: 1.2 })
plot(bands.lower, { title: 'Lower', color: '#7a5cff', width: 1.2 })
`},{id:"builtin:donchian",name:"Donchian Channels",short:"DC",pane:"overlay",code:`indicator({ pane: 'overlay' })
const length = input.number('Length', 20)
const channels = ta.donchian(candles.high, candles.low, length)

plot(channels.upper, { title: 'Upper', color: '#26a69a', width: 1.4 })
plot(channels.middle, { title: 'Middle', color: '#aab2c5', width: 1.2 })
plot(channels.lower, { title: 'Lower', color: '#ef5350', width: 1.4 })
`},{id:"builtin:supertrend",name:"Supertrend",short:"ST",pane:"overlay",code:`indicator({ pane: 'overlay' })
const factor = input.number('Factor', 3)
const atrLength = input.number('ATR length', 10)
const trend = ta.supertrend(candles.high, candles.low, candles.close, factor, atrLength)

plot(trend.line, { title: 'Supertrend', color: '#22c3e6', width: 2 })

for (let i = 1; i < trend.direction.length; i++) {
  if (trend.direction[i] !== trend.direction[i - 1]) {
    marker(i, { text: 'flip', color: '#f2c14e', position: 'above' })
  }
}
`},{id:"builtin:vwap",name:"VWAP",short:"VWAP",pane:"overlay",code:`indicator({ pane: 'overlay' })
plot(ta.vwap(candles.high, candles.low, candles.close, candles.volume), {
  title: 'VWAP',
  color: '#22c3e6',
  width: 2,
})
`},{id:"builtin:emacross",name:"EMA Cross Signals",short:"XA",pane:"overlay",code:`indicator({ pane: 'overlay' })
const fastLength = input.number('Fast length', 9)
const slowLength = input.number('Slow length', 21)
const fast = ta.ema(candles.close, fastLength)
const slow = ta.ema(candles.close, slowLength)

plot(fast, { title: 'EMA ' + fastLength, color: '#4c9aff', width: 1.6 })
plot(slow, { title: 'EMA ' + slowLength, color: '#f2c14e', width: 1.6 })

const up = ta.crossover(fast, slow)
const down = ta.crossunder(fast, slow)
for (let i = 0; i < up.length; i++) {
  if (up[i]) marker(i, { text: 'B', color: '#26a69a', position: 'below' })
  if (down[i]) marker(i, { text: 'S', color: '#ef5350', position: 'above' })
}
`},{id:"builtin:rsi",name:"Relative Strength Index",short:"RSI",pane:"separate",code:`indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
plot(ta.rsi(candles.close, length), {
  title: 'RSI ' + length,
  color: '#a78bfa',
  width: 2,
})
levels([30, 70])
`},{id:"builtin:macd",name:"MACD",short:"MACD",pane:"separate",code:`indicator({ pane: 'separate', precision: 3 })
const fast = input.number('Fast', 12)
const slow = input.number('Slow', 26)
const signalLength = input.number('Signal', 9)
const result = ta.macd(candles.close, fast, slow, signalLength)

histogram(result.histogram, { title: 'Histogram', colorUp: '#26a69a', colorDown: '#ef5350' })
plot(result.line, { title: 'MACD', color: '#4c9aff', width: 2 })
plot(result.signal, { title: 'Signal', color: '#f2c14e', width: 2 })
levels([0])
`},{id:"builtin:stoch",name:"Stochastic",short:"STOCH",pane:"separate",code:`indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const smooth = input.number('Smooth', 3)
const result = ta.stochastic(candles.high, candles.low, candles.close, length, smooth, smooth)

plot(result.k, { title: '%K', color: '#4c9aff', width: 2 })
plot(result.d, { title: '%D', color: '#f2c14e', width: 2 })
levels([20, 80])
`},{id:"builtin:adx",name:"Average Directional Index",short:"ADX",pane:"separate",code:`indicator({ pane: 'separate', precision: 2 })
const length = input.number('Length', 14)
const result = ta.adx(candles.high, candles.low, candles.close, length)

plot(result.adx, { title: 'ADX', color: '#f2c14e', width: 2 })
plot(result.plusDI, { title: '+DI', color: '#26a69a', width: 1.4 })
plot(result.minusDI, { title: '-DI', color: '#ef5350', width: 1.4 })
levels([25])
`},{id:"builtin:atr",name:"Average True Range",short:"ATR",pane:"separate",code:`indicator({ pane: 'separate', precision: 4 })
const length = input.number('Length', 14)
plot(ta.atr(candles.high, candles.low, candles.close, length), {
  title: 'ATR ' + length,
  color: '#ff9f43',
  width: 2,
})
`},{id:"builtin:obv",name:"On Balance Volume",short:"OBV",pane:"separate",code:`indicator({ pane: 'separate', precision: 0 })
plot(ta.obv(candles.close, candles.volume), {
  title: 'OBV',
  color: '#22c3e6',
  width: 2,
})
`},{id:"builtin:lux-smc",name:"Smart Money Concepts (SMC) [LuxAlgo]",short:"SMC",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const swingLength = input.number('Swing length', 10)
const showStructure = input.bool('Market structure (BOS / CHoCH)', true)
const showSwingPoints = input.bool('Swing points (HH / HL / LH / LL)', false)
const showOb = input.bool('Order blocks', true)
const maxOb = input.number('Max order blocks', 5)
const obProjection = input.number('Order block projection (bars)', 60)
const showFvg = input.bool('Fair value gaps', true)
const maxFvg = input.number('Max FVGs', 20)
const fvgExtend = input.number('FVG extension (bars)', 20)
const showEq = input.bool('Equal highs / lows', true)
const showPremium = input.bool('Premium / discount zones', true)

const bullCol = '#26a69a'
const bearCol = '#ef5350'
const neutralCol = '#ffb74d'
const structure = luxStructure(swingLength)

if (showStructure) {
  for (const event of structure.events) {
    const color = event.choch ? neutralCol : event.type === 'bull' ? bullCol : bearCol
    label(event.index, event.level, {
      text: event.choch ? 'CHoCH' : 'BOS',
      color: color,
      align: event.type === 'bull' ? 'right' : 'left',
      size: 10,
    })
    seg(event.pivotIndex, event.level, event.index, event.level, {
      color: color,
      width: 1,
      dash: event.choch ? [4, 4] : [],
    })
  }
}

if (showSwingPoints) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  for (let i = 0; i < highs.length; i++) {
    const kind = i > 0 && highs[i].price > highs[i - 1].price ? 'HH' : 'LH'
    label(highs[i].index, highs[i].price, { text: kind, color: bearCol, align: 'center', size: 9 })
  }
  for (let i = 0; i < lows.length; i++) {
    const kind = i > 0 && lows[i].price < lows[i - 1].price ? 'LL' : 'HL'
    label(lows[i].index, lows[i].price, { text: kind, color: bullCol, align: 'center', size: 9 })
  }
}

if (showOb) {
  for (const ob of luxOrderBlocks(structure.events, maxOb, obProjection)) {
    if (ob.mitigated) continue
    const color = ob.type === 'bull' ? bullCol : bearCol
    box(ob.left, ob.end, ob.top, ob.bottom, {
      color: color,
      opacity: 0.16,
      border: color,
      borderOpacity: 0.7,
    })
  }
}

if (showFvg) {
  for (const gap of luxFvgs(maxFvg, fvgExtend)) {
    if (gap.end <= gap.left) continue
    const color = gap.bull ? bullCol : bearCol
    box(gap.left, gap.end, gap.top, gap.bottom, { color: color, opacity: 0.14 })
  }
}

if (showEq) {
  const tolerance = Math.max(luxAtr(200) * 0.1, 0.0000001)
  for (const pair of luxEqhl(structure.pivots, tolerance, 6)) {
    const color = pair.bull ? bullCol : bearCol
    label(pair.b.index, pair.b.price, {
      text: pair.bull ? 'EQL' : 'EQH',
      color: color,
      align: 'center',
      size: 9,
    })
    seg(pair.a.index, pair.a.price, pair.b.index, pair.b.price, { color: color, width: 1, dash: [3, 3] })
  }
}

if (showPremium) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  if (highs.length && lows.length) {
    const top = highs[highs.length - 1].price
    const bottom = lows[lows.length - 1].price
    if (top > bottom) {
      const middle = (top + bottom) / 2
      const right = candles.close.length - 1
      box(0, right, top, middle, { color: bearCol, opacity: 0.05 })
      box(0, right, middle, bottom, { color: bullCol, opacity: 0.05 })
      seg(0, middle, right, middle, { color: '#787b86', width: 1, dash: [4, 4] })
      label(right, middle, { text: 'EQ', color: '#9aa4b8', align: 'left', size: 9 })
    }
  }
}
`},{id:"builtin:lux-fvg",name:"Fair Value Gaps [LuxAlgo]",short:"FVG",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const maxGaps = input.number('Max gaps', 24)
const extend = input.number('Extend (bars)', 20)
const showLabels = input.bool('Labels', false)
const bullCol = '#26a69a'
const bearCol = '#ef5350'

for (const gap of luxFvgs(maxGaps, extend)) {
  if (gap.end <= gap.left) continue
  const color = gap.bull ? bullCol : bearCol
  box(gap.left, gap.end, gap.top, gap.bottom, {
    color: color,
    opacity: 0.16,
    border: color,
    borderOpacity: 0.5,
  })
  if (showLabels) {
    label(gap.end, (gap.top + gap.bottom) / 2, {
      text: 'FVG',
      color: color,
      align: 'right',
      size: 9,
    })
  }
}
`},{id:"builtin:lux-orderblocks",name:"Order Blocks [LuxAlgo]",short:"OB",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const swingLength = input.number('Swing length', 10)
const maxBlocks = input.number('Max blocks', 5)
const projection = input.number('Projection (bars)', 60)
const showMitigated = input.bool('Show mitigated blocks', false)
const structure = luxStructure(swingLength)

for (const ob of luxOrderBlocks(structure.events, maxBlocks * 4, projection)) {
  if (ob.mitigated && !showMitigated) continue
  const color = ob.type === 'bull' ? '#26a69a' : '#ef5350'
  box(ob.left, ob.end, ob.top, ob.bottom, {
    color: color,
    opacity: ob.mitigated ? 0.06 : 0.16,
    border: ob.mitigated ? null : color,
    borderOpacity: 0.7,
  })
}
`},{id:"builtin:lux-marketstructure",name:"Market Structure (BOS / CHoCH) [LuxAlgo]",short:"MS",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const swingLength = input.number('Swing length', 10)
const showSwings = input.bool('Swing points', false)
const structure = luxStructure(swingLength)
const bullCol = '#26a69a'
const bearCol = '#ef5350'
const neutralCol = '#ffb74d'

for (const event of structure.events) {
  const color = event.choch ? neutralCol : event.type === 'bull' ? bullCol : bearCol
  label(event.index, event.level, {
    text: event.choch ? 'CHoCH' : 'BOS',
    color: color,
    align: event.type === 'bull' ? 'right' : 'left',
    size: 10,
  })
  seg(event.pivotIndex, event.level, event.index, event.level, {
    color: color,
    width: 1,
    dash: event.choch ? [4, 4] : [],
  })
}

if (showSwings) {
  const highs = structure.pivots.highs
  const lows = structure.pivots.lows
  for (let i = 0; i < highs.length; i++) {
    const kind = i > 0 && highs[i].price > highs[i - 1].price ? 'HH' : 'LH'
    label(highs[i].index, highs[i].price, { text: kind, color: bearCol, align: 'center', size: 9 })
  }
  for (let i = 0; i < lows.length; i++) {
    const kind = i > 0 && lows[i].price < lows[i - 1].price ? 'LL' : 'HL'
    label(lows[i].index, lows[i].price, { text: kind, color: bullCol, align: 'center', size: 9 })
  }
}
`},{id:"builtin:lux-sr",name:"Support & Resistance Levels with Breaks [LuxAlgo]",short:"S/R",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const leftBars = input.number('Left bars', 15)
const rightBars = input.number('Right bars', 15)
const maxLevels = input.number('Max levels per side', 6)
const showBreaks = input.bool('Show breaks', true)
const pivots = luxPivots(leftBars, rightBars)
const n = candles.close.length

function drawLevels(list, isResistance) {
  const color = isResistance ? '#ef5350' : '#4c9aff'
  const recent = list.slice(-maxLevels)
  for (const pivot of recent) {
    let end = n - 1
    let brokenAt = -1
    for (let j = pivot.at; j < n; j++) {
      const broken = isResistance ? candles.close[j] > pivot.price : candles.close[j] < pivot.price
      if (broken) { end = j; brokenAt = j; break }
    }
    seg(pivot.index, pivot.price, end, pivot.price, { color: color, width: 1.3 })
    label(end, pivot.price, {
      text: isResistance ? 'R' : 'S',
      color: color,
      align: 'left',
      size: 9,
    })
    if (showBreaks && brokenAt >= 0) {
      marker(brokenAt, {
        text: 'B',
        color: color,
        position: isResistance ? 'above' : 'below',
      })
    }
  }
}

drawLevels(pivots.highs, true)
drawLevels(pivots.lows, false)
`},{id:"builtin:lux-trendlines",name:"Trendlines with Breaks [LuxAlgo]",short:"TL",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const swingLength = input.number('Swing length', 8)
const maxLines = input.number('Max trendlines per side', 3)
const extend = input.number('Extend (bars)', 20)
const pivots = luxPivots(swingLength)
const n = candles.close.length

function drawTrendlines(list, isHigh) {
  const color = isHigh ? '#ef5350' : '#26a69a'
  const limit = Math.min(list.length - 1, maxLines)
  for (let k = 0; k < limit; k++) {
    const first = list[list.length - 1 - k - 1]
    const second = list[list.length - 1 - k]
    if (!first || !second || second.index <= first.index) continue
    const slope = (second.price - first.price) / (second.index - first.index)
    const at = (index) => first.price + slope * (index - first.index)
    const sideAbove = candles.close[second.at] > at(second.at)
    let end = n - 1 + extend
    let brokenAt = -1
    for (let j = second.at; j < n; j++) {
      const lineValue = at(j)
      const broken = sideAbove ? candles.close[j] < lineValue : candles.close[j] > lineValue
      if (broken) { end = j; brokenAt = j; break }
    }
    seg(first.index, first.price, end, at(end), { color: color, width: 1.2 })
    if (brokenAt >= 0) {
      label(brokenAt, at(brokenAt), {
        text: 'Break',
        color: color,
        align: 'center',
        size: 9,
      })
    }
  }
}

drawTrendlines(pivots.highs, true)
drawTrendlines(pivots.lows, false)
`},{id:"builtin:lux-eqhl",name:"Equal Highs & Lows [LuxAlgo]",short:"EQH/EQL",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const swingLength = input.number('Swing length', 5)
const threshold = input.number('Threshold (ATR)', 0.1)
const maxPairs = input.number('Max pairs', 8)
const pivots = luxPivots(swingLength)
const tolerance = Math.max(luxAtr(200) * threshold, 0.0000001)

for (const pair of luxEqhl(pivots, tolerance, maxPairs)) {
  const color = pair.bull ? '#26a69a' : '#ef5350'
  label(pair.b.index, pair.b.price, {
    text: pair.bull ? 'EQL' : 'EQH',
    color: color,
    align: 'center',
    size: 9,
  })
  seg(pair.a.index, pair.a.price, pair.b.index, pair.b.price, { color: color, width: 1, dash: [3, 3] })
}
`},{id:"builtin:lux-nwe",name:"Nadaraya-Watson Envelope [LuxAlgo]",short:"NWE",pane:"overlay",code:`indicator({ pane: 'overlay' })

const bandwidth = input.number('Bandwidth', 8)
const multiplier = input.number('Multiplier', 3)
const lookback = Math.max(10, Math.round(input.number('Lookback', 200)))
const n = candles.close.length
const basis = new Array(n).fill(null)
const upper = new Array(n).fill(null)
const lower = new Array(n).fill(null)
const bw = Math.max(1, bandwidth)
const windowSize = Math.max(8, Math.round(bw * 4))

for (let i = 0; i < n; i++) {
  let weightSum = 0
  let valueSum = 0
  const from = Math.max(0, i - Math.min(lookback, windowSize))
  for (let j = from; j <= i; j++) {
    const weight = Math.exp(-Math.pow(i - j, 2) / (2 * bw * bw))
    weightSum += weight
    valueSum += weight * candles.close[j]
  }
  if (!weightSum) continue
  const ma = valueSum / weightSum
  let error = 0
  for (let j = from; j <= i; j++) {
    const weight = Math.exp(-Math.pow(i - j, 2) / (2 * bw * bw))
    error += weight * Math.pow(candles.close[j] - ma, 2)
  }
  const rmse = Math.sqrt(error / weightSum)
  basis[i] = ma
  upper[i] = ma + multiplier * rmse
  lower[i] = ma - multiplier * rmse
}

plot(basis, { title: 'Basis', color: '#4c9aff', width: 1.6 })
plot(upper, { title: 'Upper', color: '#ef5350', width: 1.1 })
plot(lower, { title: 'Lower', color: '#26a69a', width: 1.1 })
`},{id:"builtin:lux-volumeprofile",name:"Volume Profile [LuxAlgo]",short:"VP",pane:"overlay",code:`indicator({ pane: 'overlay' })

const lookback = Math.max(10, Math.round(input.number('Lookback (bars)', 200)))
const rows = Math.max(2, Math.round(input.number('Rows', 30)))
const valueArea = input.number('Value area %', 70)
const showPoc = input.bool('Highlight POC', true)
const n = candles.close.length
const from = Math.max(0, n - lookback)
let low = Infinity
let high = -Infinity
for (let i = from; i < n; i++) {
  low = Math.min(low, candles.low[i])
  high = Math.max(high, candles.high[i])
}
if (!Number.isFinite(low) || !Number.isFinite(high) || high <= low) throw new Error('Not enough price range for a volume profile.')

const bins = new Array(rows).fill(0)
const step = (high - low) / rows
for (let i = from; i < n; i++) {
  const volume = candles.volume[i] || 0
  const first = Math.max(0, Math.min(rows - 1, Math.floor((candles.low[i] - low) / step)))
  const last = Math.max(0, Math.min(rows - 1, Math.floor((candles.high[i] - low) / step)))
  const spread = last - first + 1
  for (let b = first; b <= last; b++) bins[b] += volume / spread
}

let maxVolume = 0
let poc = 0
let totalVolume = 0
for (let b = 0; b < rows; b++) {
  totalVolume += bins[b]
  if (bins[b] > maxVolume) { maxVolume = bins[b]; poc = b }
}

const order = []
for (let b = 0; b < rows; b++) order.push(b)
order.sort((a, b) => bins[b] - bins[a])
const selected = new Set()
let covered = 0
for (const b of order) {
  selected.add(b)
  covered += bins[b]
  if (totalVolume && covered / totalVolume >= valueArea / 100) break
}

const right = n - 1
const width = Math.max(8, Math.min(80, Math.round(lookback * 0.3)))
for (let b = 0; b < rows; b++) {
  const ratio = maxVolume ? bins[b] / maxVolume : 0
  if (ratio <= 0.01) continue
  const bottom = low + step * b
  const top = bottom + step
  const left = right - width * ratio
  box(left, right, top, bottom, {
    color: selected.has(b) ? '#4c9aff' : '#5c6270',
    opacity: 0.16,
  })
}

if (showPoc) {
  const pocBottom = low + step * poc
  const pocTop = pocBottom + step
  box(right - width, right, pocTop, pocBottom, { color: '#ffb74d', opacity: 0.28, border: '#ffb74d' })
  label(right, (pocTop + pocBottom) / 2, {
    text: 'POC ' + pocBottom.toFixed(ctx.precision || 2),
    color: '#ffb74d',
    align: 'left',
    size: 9,
  })
}
`},{id:"builtin:sessions",name:"Trading Sessions",short:"SESSIONS",pane:"overlay",code:`indicator({ pane: 'overlay' })

// Trading Sessions, ported from the TradingView sessions indicator.
// Wall-clock times come from IANA zones, so London/New York automatically
// follow daylight-saving changes (no fixed GMT offsets).
const interval = String(ctx.meta && ctx.meta.interval || '')
if (interval === '1d' || interval === '1wk' || interval === '1mo') {
  throw new Error('Trading Sessions works on intraday timeframes only.')
}

const showNames = input.bool('Show session names', true)
const showOC = input.bool('Draw session open and close lines', true)
const showRange = input.bool('Show tick range for each session', true)
const showAverage = input.bool('Show average price per session', true)
const showTokyo = input.bool('Show first session', true)
const showLondon = input.bool('Show second session', true)
const showNewYork = input.bool('Show third session', true)
const tokyoTime = input.string('First session time', '0900-1500')
const tokyoZone = input.string('First session timezone', 'Asia/Tokyo')
const londonTime = input.string('Second session time', '0830-1630')
const londonZone = input.string('Second session timezone', 'Europe/London')
const nyTime = input.string('Third session time', '0930-1600')
const nyZone = input.string('Third session timezone', 'America/New_York')

const specs = [
  { show: showTokyo, name: 'Tokyo', session: tokyoTime, tz: tokyoZone, color: '#2962FF' },
  { show: showLondon, name: 'London', session: londonTime, tz: londonZone, color: '#FF9800' },
  { show: showNewYork, name: 'New York', session: nyTime, tz: nyZone, color: '#089981' },
]

// One Intl call per UTC hour per zone, then pure arithmetic. This keeps a
// month of 15m bars under ~20ms while still following DST transitions.
const offsetCache = new Map()
const zoneFormats = new Map()
function zoneFormat(tz) {
  let formatter = zoneFormats.get(tz)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
    zoneFormats.set(tz, formatter)
  }
  return formatter
}
function offsetAt(ms, tz) {
  const hour = Math.floor(ms / 3600000)
  const key = tz + '|' + hour
  const hit = offsetCache.get(key)
  if (hit !== undefined) return hit
  let offset = 0
  try {
    const parts = zoneFormat(tz).formatToParts(new Date(hour * 3600000))
    const get = (type) => Number((parts.find((part) => part.type === type) || {}).value)
    const wall = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'))
    offset = Math.round((wall - hour * 3600000) / 60000)
  } catch (error) {
    offset = 0
  }
  offsetCache.set(key, offset)
  return offset
}
function clockAt(ms, tz) {
  const offset = offsetAt(ms, tz)
  const local = new Date(ms + offset * 60000)
  return {
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
    day: local.toISOString().slice(0, 10),
  }
}

function windowOf(text) {
  const match = String(text).match(/^(\\d{2})(\\d{2})-(\\d{2})(\\d{2})$/)
  if (!match) return null
  return { start: Number(match[1]) * 60 + Number(match[2]), end: Number(match[3]) * 60 + Number(match[4]) }
}

const digits = Math.max(0, Math.min(8, Number(ctx.precision) || 2))
const tickSize = Math.pow(10, -digits)
const count = candles.close.length

for (const spec of specs) {
  if (!spec.show) continue
  const window = windowOf(spec.session)
  if (!window) continue
  let active = null

  function finish(session) {
    if (!session || session.end < session.start) return
    const top = session.top
    const bottom = session.bottom
    if (!(top > bottom)) return
    const average = session.sum / session.bars
    box(session.start, session.end, top, bottom, { color: spec.color, opacity: 0.15 })
    if (showOC) {
      box(
        session.start,
        session.end,
        Math.max(session.open, session.close),
        Math.min(session.open, session.close),
        { color: spec.color, opacity: 0.15 },
      )
      seg(session.start, session.open, session.end, session.open, { color: spec.color, dash: [4, 4] })
      seg(session.start, session.close, session.end, session.close, { color: spec.color, dash: [4, 4] })
    }
    if (showAverage) {
      seg(session.start, average, session.end, average, { color: spec.color, width: 2, dash: [1, 3] })
    }
    const rows = []
    if (showRange) {
      const ticks = (top - bottom) / tickSize
      rows.push('Range: ' + ticks.toLocaleString('en-US', { maximumFractionDigits: 0 }))
    }
    if (showAverage) {
      rows.push('Avg: ' + average.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }))
    }
    if (showNames) rows.push(spec.name)
    if (rows.length) {
      label(session.end, bottom - (rows.length * 13) / 2 - 2, {
        text: rows.join('\\n'),
        color: spec.color,
        align: 'right',
        size: 10,
      })
    }
  }

  for (let i = 0; i < count; i++) {
    const wall = clockAt(candles.time[i], spec.tz)
    const inside = wall.minutes >= window.start && wall.minutes < window.end
    if (inside) {
      if (!active || active.day !== wall.day) {
        finish(active)
        active = {
          start: i,
          end: i,
          day: wall.day,
          top: candles.high[i],
          bottom: candles.low[i],
          open: candles.open[i],
          close: candles.close[i],
          sum: candles.close[i],
          bars: 1,
        }
      } else {
        active.end = i
        active.top = Math.max(active.top, candles.high[i])
        active.bottom = Math.min(active.bottom, candles.low[i])
        active.close = candles.close[i]
        active.sum += candles.close[i]
        active.bars += 1
      }
    } else if (active) {
      finish(active)
      active = null
    }
  }
  finish(active)
}
`},{id:"builtin:liquidity",name:"Liquidity Pools [LuxAlgo]",short:"LIQ",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })

// Port of LuxAlgo Liquidity Pools. The reference candles, contact counting,
// confirmation delay, zone merging and two-bar mitigation follow the original
// Pine state machine bar by bar.
const cNum = Math.max(2, Math.round(input.number('Zone Contact Amount', 2)))
const gapCount = Math.max(0, Math.round(input.number('Bars Required Between Each Contact', 5)))
const wait = Math.max(0, Math.round(input.number('Confirmation Bars', 10)))
const volTog = input.bool('Display Volume Labels', true)
const bullColor = '#089981'
const bearColor = '#f23645'
const MAX_ZONES = 500

const n = candles.close.length
if (n < 2) return

const cTop = new Array(n)
const cBot = new Array(n)
for (let i = 0; i < n; i++) {
  cTop[i] = Math.max(candles.open[i], candles.close[i])
  cBot[i] = Math.min(candles.open[i], candles.close[i])
}

const snapshot = (i) => ({ h: candles.high[i], t: cTop[i], b: cBot[i], l: candles.low[i], bi: i })
let hst = snapshot(0)
let lst = snapshot(0)
let hCount = 0
let lCount = 0
let lastHWick = 0
let lastLWick = 0
let hiVol = 0
let loVol = 0
let hZn = null
let lZn = null
const bullZones = []
const bearZones = []
let bsHW = 0
let bsLW = 0
let prevHWick = false
let prevLWick = false
let hstT1 = hst.t
let hstT2 = NaN
let lstB1 = lst.b
let lstB2 = NaN
let prevBsHW = 0
let prevBsLW = 0

function compactVolume(value) {
  const abs = Math.abs(value)
  const trim = (text) => text.replace(/\\.0+$/, '').replace(/(\\.\\d\\d)0$/, '$1')
  if (abs >= 1000000000) return trim((value / 1000000000).toFixed(2)) + 'B'
  if (abs >= 1000000) return trim((value / 1000000).toFixed(2)) + 'M'
  if (abs >= 1000) return trim((value / 1000).toFixed(2)) + 'K'
  return String(Math.round(value))
}

function insideVolume(i, top, bottom) {
  const range = candles.high[i] - candles.low[i]
  const volume = candles.volume[i] || 0
  if (!(range > 0)) return volume
  const high = Math.min(candles.high[i], top)
  const low = Math.max(candles.low[i], bottom)
  return Math.max(0, (high - low) / range) * volume
}

function keep(list, zone) {
  list.push(zone)
  if (list.length > MAX_ZONES) list.shift()
}

for (let i = 1; i < n; i++) {
  const high = candles.high[i]
  const low = candles.low[i]
  const close = candles.close[i]
  const top = cTop[i]
  const bot = cBot[i]

  // Adjusting high and low reference candles.
  if (high > hst.h && (top > hst.h || top < hst.t)) {
    if (hCount > 1) {
      lst = snapshot(i)
      loVol = 0
      lCount = 0
    }
    hst = snapshot(i)
    hiVol = 0
    hCount = 1
    lastHWick = i
  }
  if (low < lst.l && (bot < lst.l || bot > lst.b)) {
    if (lCount > 1) {
      hst = snapshot(i)
      hiVol = 0
      hCount = 0
    }
    lst = snapshot(i)
    loVol = 0
    lCount = 1
    lastLWick = i
  }

  const hWick = high > hst.t && top <= hst.t
  const lWick = low < lst.b && bot >= lst.b

  // A contact only counts one bar later, once the reference level has been
  // stable for two bars and enough bars separate it from the previous touch.
  if (i > 1 && prevHWick && hstT1 === hstT2 && prevBsHW > gapCount) {
    hCount += 1
    lastHWick = i - 1
  }
  if (i > 1 && prevLWick && lstB1 === lstB2 && prevBsLW > gapCount) {
    lCount += 1
    lastLWick = i - 1
  }

  bsHW = Math.abs(lastHWick - i)
  bsLW = Math.abs(lastLWick - i)

  if (high > hst.h) hst.h = high
  if (low < lst.l) lst.l = low

  // Trapped volume beyond each reference level.
  const range = high - low
  if (range > 0) {
    hiVol += (Math.max(high - hst.t, 0) / range) * (candles.volume[i] || 0)
    loVol += (Math.max(lst.b - low, 0) / range) * (candles.volume[i] || 0)
  }

  const hwCross = bsHW > wait && prevBsHW <= wait
  const lwCross = bsLW > wait && prevBsLW <= wait

  // Bearish pool (resistance) from repeated high contacts.
  if (hCount >= cNum && hwCross && close < hst.t) {
    const zone = hZn
    const zt = zone ? zone.top : null
    const zb = zone ? zone.bottom : null
    if (zone && hst.bi === zone.left) {
      zone.top = Math.max(hst.h, zt)
      zone.bottom = Math.min(hst.t, zt)
    } else if (zone && hst.h <= zt && hst.t >= zt) {
      zone.right = i
      zone.vol += hiVol
      hZn = null
    } else if (zone && hst.h > zt && hst.t < zt) {
      // Straddling reference: merge the union of both bounds.
      zone.top = Math.max(hst.h, zt)
      zone.bottom = Math.min(hst.t, zb)
      zone.right = i
      zone.vol += hiVol
      hZn = null
    } else {
      hZn = { left: hst.bi, right: i, top: hst.h, bottom: hst.t, vol: hiVol, state: 0, lineEnd: i }
      keep(bearZones, hZn)
    }
  }

  // Bullish pool (support) from repeated low contacts.
  if (lCount >= cNum && lwCross && close > lst.b) {
    const zone = lZn
    const zt = zone ? zone.top : null
    const zb = zone ? zone.bottom : null
    if (zone && lst.bi === zone.left) {
      zone.top = Math.max(lst.b, zt)
      zone.bottom = Math.min(lst.l, zb)
    } else if (zone && lst.b <= zt && lst.l >= zb) {
      zone.right = i
      zone.vol += loVol
      lZn = null
    } else if (
      zone &&
      ((lst.b > zt && lst.l < zt) || (lst.b > zb && lst.l < zb) || (lst.b > zt && lst.l < zb))
    ) {
      zone.top = Math.max(lst.b, zt)
      zone.bottom = Math.min(lst.l, zb)
      zone.right = i
      zone.vol += loVol
      lZn = null
    } else {
      lZn = { left: lst.bi, right: i, top: lst.b, bottom: lst.l, vol: loVol, state: 0, lineEnd: i }
      keep(bullZones, lZn)
    }
  }

  // Live zones keep extending their boundary until price closes through.
  for (let index = bullZones.length - 1; index >= 0; index--) {
    const zone = bullZones[index]
    const zt = Math.max(zone.top, zone.bottom)
    const zb = Math.min(zone.top, zone.bottom)
    if (index === bullZones.length - 1) {
      if (
        (high < zt && high > zb) ||
        (low < zt && low > zb) ||
        (high >= zt && low <= zb)
      ) {
        zone.vol += insideVolume(i, zt, zb)
      }
    }
    if (close < zb) {
      if (zone.state < 0) {
        bullZones.splice(index, 1)
        continue
      }
      zone.state -= 1
    } else {
      zone.state = 0
      zone.lineEnd = i
    }
  }

  for (let index = bearZones.length - 1; index >= 0; index--) {
    const zone = bearZones[index]
    const zt = Math.max(zone.top, zone.bottom)
    const zb = Math.min(zone.top, zone.bottom)
    if (index === bearZones.length - 1) {
      if (
        (high < zt && high > zb) ||
        (low < zt && low > zb) ||
        (high >= zt && low <= zb)
      ) {
        zone.vol += insideVolume(i, zt, zb)
      }
    }
    if (close > zt) {
      if (zone.state < 0) {
        bearZones.splice(index, 1)
        continue
      }
      zone.state -= 1
    } else {
      zone.state = 0
      zone.lineEnd = i
    }
  }

  prevHWick = hWick
  prevLWick = lWick
  hstT2 = hstT1
  lstB2 = lstB1
  hstT1 = hst.t
  lstB1 = lst.b
  prevBsHW = bsHW
  prevBsLW = bsLW
}

function drawZones(zones, color, bull) {
  for (const zone of zones) {
    const top = Math.max(zone.top, zone.bottom)
    const bottom = Math.min(zone.top, zone.bottom)
    box(zone.left, zone.right, top, bottom, {
      color: color,
      opacity: 0.15,
      border: color,
      borderOpacity: 0.75,
      borderWidth: 1,
    })
    // The level line (and its volume label) runs to the current bar until the
    // pool is mitigated.
    const level = bull ? top : bottom
    const end = Math.max(zone.right, zone.lineEnd == null ? zone.right : zone.lineEnd)
    seg(zone.left, level, end, level, { color: color, width: 1 })
    if (volTog) {
      label(end, level, {
        text: (bull ? '\\n' : '') + compactVolume(zone.vol) + (bull ? '' : '\\n'),
        color: color,
        align: 'right',
        size: 9,
      })
    }
  }
}

drawZones(bullZones, bullColor, true)
drawZones(bearZones, bearColor, false)
`},{id:"builtin:lux-voids",name:"Liquidity Voids [LuxAlgo]",short:"VOID",pane:"overlay",code:`indicator({ pane: 'overlay' })

const maxVoids = input.number('Max voids', 12)
const extend = input.number('Extend (bars)', 12)
const showLabels = input.bool('Labels', true)
const voidColor = '#7e57c2'

const n = candles.close.length
const top = (i) => Math.max(candles.open[i], candles.close[i])
const bottom = (i) => Math.min(candles.open[i], candles.close[i])
const voids = []

for (let i = 1; i < n; i++) {
  // A void is a pocket the bodies never covered: one-directional displacement.
  if (bottom(i) > top(i - 1)) {
    voids.push({ left: i - 1, right: i, top: bottom(i), bottom: top(i - 1), filled: false })
  } else if (top(i) < bottom(i - 1)) {
    voids.push({ left: i - 1, right: i, top: bottom(i - 1), bottom: top(i), filled: false })
  }
  for (const v of voids) {
    if (v.filled || i <= v.right) continue
    if (candles.low[i] <= v.top && candles.high[i] >= v.bottom) {
      v.filled = true
      v.right = i
    }
  }
  if (voids.length > 240) voids.shift()
}

const live = voids.filter((v) => !v.filled).slice(-Math.max(1, Math.round(maxVoids)))
for (const v of live) {
  const end = Math.min(n - 1, v.right + Math.max(0, Math.round(extend)))
  box(v.left, end, v.top, v.bottom, {
    color: voidColor,
    opacity: 0.12,
    border: voidColor,
    borderOpacity: 0.45,
  })
  if (showLabels) {
    label(end, (v.top + v.bottom) / 2, {
      text: 'VOID',
      color: voidColor,
      align: 'right',
      size: 8,
    })
  }
}
`},{id:"builtin:lux-premium-discount",name:"Premium / Discount Zones [LuxAlgo]",short:"P/D",pane:"overlay",code:`indicator({ pane: 'overlay' })

const rangeLength = input.number('Range length', 120)
const showOte = input.bool('Show OTE band', true)
const n = candles.close.length
const len = Math.max(10, Math.round(rangeLength))
const from = Math.max(0, n - len)

let hi = -Infinity
let lo = Infinity
for (let i = from; i < n; i++) {
  hi = Math.max(hi, candles.high[i])
  lo = Math.min(lo, candles.low[i])
}

if (Number.isFinite(hi) && Number.isFinite(lo) && hi > lo) {
  const mid = (hi + lo) / 2
  const last = n - 1
  box(from, last, hi, mid, { color: '#ef5350', opacity: 0.05 })
  box(from, last, mid, lo, { color: '#26a69a', opacity: 0.05 })
  seg(from, mid, last, mid, { color: '#787b86', width: 1, dash: [4, 4] })
  label(last, mid, { text: 'EQ', color: '#9aa4b8', align: 'right', size: 9 })
  label(last, hi, { text: 'Premium', color: '#ef5350', align: 'right', size: 8 })
  label(last, lo, { text: 'Discount', color: '#26a69a', align: 'right', size: 8 })

  if (showOte) {
    const span = hi - lo
    const top = lo + span * 0.79
    const bottom = lo + span * 0.62
    box(from, last, top, bottom, {
      color: '#f2c14e',
      opacity: 0.1,
      border: '#f2c14e',
      borderOpacity: 0.5,
    })
    seg(from, top, last, top, { color: '#f2c14e', width: 1, dash: [2, 3] })
    seg(from, bottom, last, bottom, { color: '#f2c14e', width: 1, dash: [2, 3] })
    label(last, top, { text: '0.79', color: '#f2c14e', align: 'right', size: 8 })
    label(last, bottom, { text: '0.62', color: '#f2c14e', align: 'right', size: 8 })
  }
}
`},{id:"builtin:lux-killzones",name:"ICT Killzones [LuxAlgo]",short:"KZ",pane:"overlay",code:`indicator({ pane: 'overlay' })

const showAsia = input.bool('Asia 00-04 UTC', true)
const showLondon = input.bool('London 07-10 UTC', true)
const showNyAm = input.bool('New York AM 12-15 UTC', true)
const showNyPm = input.bool('New York PM 17-19 UTC', true)
const showBullets = input.bool('Silver Bullet 10-11, 14-15 UTC', true)
const showLabels = input.bool('Labels', true)

const sessions = [
  { name: 'Asia', from: 0, to: 4, on: showAsia, color: '#5c6bc0' },
  { name: 'London', from: 7, to: 10, on: showLondon, color: '#26a69a' },
  { name: 'NY AM', from: 12, to: 15, on: showNyAm, color: '#ef5350' },
  { name: 'NY PM', from: 17, to: 19, on: showNyPm, color: '#ff9f43' },
]
const bullets = [
  { name: 'Bullet', from: 10, to: 11, color: '#a78bfa' },
  { name: 'Bullet', from: 14, to: 15, color: '#a78bfa' },
]

const n = candles.close.length
const ms = (i) => {
  const t = Number(candles.time[i])
  return t > 100000000000 ? t : t * 1000
}

const active = {}
const drawn = []
for (let i = 0; i < n; i++) {
  const d = new Date(ms(i))
  const hour = d.getUTCHours()
  const day = Math.floor(ms(i) / 86400000)
  const open = []
  for (const s of sessions) if (s.on && hour >= s.from && hour < s.to) open.push(s)
  if (showBullets) for (const b of bullets) if (hour >= b.from && hour < b.to) open.push(b)
  const seen = {}
  for (const s of open) {
    const key = s.name + ':' + s.from + ':' + day
    seen[key] = true
    let zone = active[key]
    if (!zone) {
      zone = {
        name: s.name,
        color: s.color,
        left: i,
        right: i,
        top: candles.high[i],
        bottom: candles.low[i],
      }
      active[key] = zone
      drawn.push(zone)
    } else {
      zone.right = i
      zone.top = Math.max(zone.top, candles.high[i])
      zone.bottom = Math.min(zone.bottom, candles.low[i])
    }
  }
  for (const key in active) if (!seen[key]) delete active[key]
}

for (const zone of drawn) {
  box(zone.left, zone.right, zone.top, zone.bottom, {
    color: zone.color,
    opacity: 0.07,
    border: zone.color,
    borderOpacity: 0.35,
  })
  if (showLabels) {
    label(zone.right, zone.top, {
      text: zone.name,
      color: zone.color,
      align: 'right',
      size: 8,
    })
  }
}
`},{id:"builtin:lux-squeeze",name:"Squeeze Momentum [LuxAlgo]",short:"SQZ",pane:"separate",code:`indicator({ pane: 'separate', precision: 4 })

const length = input.number('BB / KC length', 20)
const bbMult = input.number('BB mult', 2)
const kcMult = input.number('KC mult', 1.5)

const basis = ta.sma(candles.close, length)
const dev = ta.stdev(candles.close, length)
const atr = ta.atr(candles.high, candles.low, candles.close, length)
const upper = ta.highest(candles.high, length)
const lower = ta.lowest(candles.low, length)
const n = candles.close.length

const source = []
const squeeze = []
const released = []
for (let i = 0; i < n; i++) {
  const mid = basis[i] == null || upper[i] == null ? null : (basis[i] + (upper[i] + lower[i]) / 2) / 2
  source.push(mid == null ? null : candles.close[i] - mid)
  const bbUp = basis[i] == null || dev[i] == null ? null : basis[i] + bbMult * dev[i]
  const bbLo = basis[i] == null || dev[i] == null ? null : basis[i] - bbMult * dev[i]
  const kcUp = basis[i] == null || atr[i] == null ? null : basis[i] + kcMult * atr[i]
  const kcLo = basis[i] == null || atr[i] == null ? null : basis[i] - kcMult * atr[i]
  const on = bbUp != null && kcUp != null && bbUp < kcUp && bbLo > kcLo
  squeeze.push(on)
  const was = i > 0 && squeeze[i - 1]
  released.push(was && !on)
}

function linreg(values, len) {
  const out = new Array(values.length).fill(null)
  for (let i = 0; i < values.length; i++) {
    if (i < len - 1) continue
    let sx = 0
    let sy = 0
    let sxy = 0
    let sx2 = 0
    let ok = true
    for (let j = 0; j < len; j++) {
      const y = values[i - len + 1 + j]
      if (y == null || !Number.isFinite(y)) {
        ok = false
        break
      }
      sx += j
      sy += y
      sxy += j * y
      sx2 += j * j
    }
    if (!ok) continue
    const slope = (len * sxy - sx * sy) / (len * sx2 - sx * sx)
    const offset = (sy - slope * sx) / len
    out[i] = offset + slope * (len - 1)
  }
  return out
}

const momentum = linreg(source, length)
histogram(momentum, { title: 'Momentum', colorUp: '#26a69a', colorDown: '#ef5350' })
levels([0])
for (let i = 0; i < n; i++) {
  if (released[i] && momentum[i] != null) {
    marker(i, {
      price: momentum[i],
      text: 'SQZ',
      color: '#f2c14e',
      position: 'above',
    })
  }
}
`},{id:"builtin:lux-wavetrend",name:"WaveTrend Oscillator [LuxAlgo]",short:"WT",pane:"separate",code:`indicator({ pane: 'separate', precision: 2 })

const channel = input.number('Channel length', 10)
const average = input.number('Average length', 21)
const n = candles.close.length

const ap = []
for (let i = 0; i < n; i++) ap.push((candles.high[i] + candles.low[i] + candles.close[i]) / 3)
const esa = ta.ema(ap, channel)
const diff = []
for (let i = 0; i < n; i++) diff.push(esa[i] == null ? null : Math.abs(ap[i] - esa[i]))
const d = ta.ema(diff, channel)
const ci = []
for (let i = 0; i < n; i++) {
  if (d[i] == null || d[i] === 0 || esa[i] == null) ci.push(null)
  else ci.push((ap[i] - esa[i]) / (0.015 * d[i]))
}
const wt1 = ta.ema(ci, average)
const wt2 = ta.sma(wt1, 4)

plot(wt1, { title: 'WT 1', color: '#4c9aff', width: 2 })
plot(wt2, { title: 'WT 2', color: '#f2c14e', width: 1.4 })
levels([-60, -50, 50, 60])

// Only the oversold/overbought crosses are signals; every cross would be noise.
for (let i = 1; i < n; i++) {
  if (wt1[i] == null || wt2[i] == null || wt1[i - 1] == null || wt2[i - 1] == null) continue
  const up = wt1[i - 1] <= wt2[i - 1] && wt1[i] > wt2[i]
  const down = wt1[i - 1] >= wt2[i - 1] && wt1[i] < wt2[i]
  if (up && wt1[i] <= -40) marker(i, { price: wt1[i], text: 'buy', color: '#26a69a', position: 'below' })
  if (down && wt1[i] >= 40) marker(i, { price: wt1[i], text: 'sell', color: '#ef5350', position: 'above' })
}
`},{id:"builtin:lux-divergences",name:"Divergences (RSI) [LuxAlgo]",short:"DIV",pane:"overlay",code:`indicator({ pane: 'overlay' })
${yt}

const rsiLength = input.number('RSI length', 14)
const pivotLength = input.number('Pivot length', 5)
const showHidden = input.bool('Hidden divergences', false)
const bullCol = '#26a69a'
const bearCol = '#ef5350'

const rsi = ta.rsi(candles.close, rsiLength)
const pivots = luxPivots(pivotLength)

const found = []
function link(a, b, priceA, priceB, color, text, above) {
  found.push({ a: a.index, b: b.index, priceA: priceA, priceB: priceB, color: color, text: text })
}

for (let i = 1; i < pivots.lows.length; i++) {
  const a = pivots.lows[i - 1]
  const b = pivots.lows[i]
  const ra = rsi[a.index]
  const rb = rsi[b.index]
  if (ra == null || rb == null) continue
  if (b.price < a.price && rb > ra) {
    link(a, b, a.price, b.price, bullCol, 'Bull', false)
  } else if (showHidden && b.price > a.price && rb < ra) {
    link(a, b, a.price, b.price, bullCol, 'Hidden', false)
  }
}

for (let i = 1; i < pivots.highs.length; i++) {
  const a = pivots.highs[i - 1]
  const b = pivots.highs[i]
  const ra = rsi[a.index]
  const rb = rsi[b.index]
  if (ra == null || rb == null) continue
  if (b.price > a.price && rb < ra) {
    link(a, b, a.price, b.price, bearCol, 'Bear', true)
  } else if (showHidden && b.price < a.price && rb > ra) {
    link(a, b, a.price, b.price, bearCol, 'Hidden', true)
  }
}

// Recent divergences only: older ones are noise on a 1000-bar chart.
const limit = Math.max(1, Math.round(input.number('Max divergences', 16)))
for (const item of found.slice(-limit)) {
  seg(item.a, item.priceA, item.b, item.priceB, { color: item.color, width: 1.4, dash: [3, 3] })
  label(item.b, item.priceB, { text: item.text, color: item.color, align: 'center', size: 9 })
}
`}];var xi=["USD","CAD","EUR","GBP","CHF","JPY","CNY","AUD","NZD"],Mi={USD:"#ff5c5c",CAD:"#ff8a65",EUR:"#5b8dff",GBP:"#ffb74d",CHF:"#ff6b9d",JPY:"#b388ff",CNY:"#ff5252",AUD:"#4dd0e1",NZD:"#64b5f6"},pe=Math.PI/180;function fe(i){let t=String(i||"").toLowerCase();return t==="high"?3:t==="medium"?2:t==="low"?1:0}function Ci(i){return String(i).padStart(2,"0")}function tt(i){return String(i??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Ve(i){return new Date(i).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}function Ye(i){let t=Math.round((i-Date.now())/6e4);if(t<=0)return"released";if(t<60)return`in ${t}m`;let e=Math.floor(t/60);return e<24?`in ${e}h ${Ci(t%60)}m`:`in ${Math.floor(e/24)}d ${e%24}h`}function fn(){let i=document.getElementById("factory-modal");if(!i)return;let t=document.getElementById("open-factory"),e=document.getElementById("close-factory"),n=document.getElementById("factory-globe"),o=document.getElementById("factory-news"),l=document.getElementById("factory-count"),a=document.getElementById("factory-source"),r=document.getElementById("factory-clock"),c=document.getElementById("factory-ticker-track"),d=document.getElementById("factory-globe-tip");if(!n||!o||!c)return;let u=n.getContext("2d");if(!u)return;let h=[],f=null,m=!1,v=0,g=0,y=null,b=1,x=1,M=1,C=[],k=0,L=new Int8Array(0),w={yaw:-.72,pitch:.3,zoom:1,vx:0,vy:0,dragging:!1,lastX:0,lastY:0},N=new Map,$=[[],[],[],[],[]],z=["rgba(68, 118, 172, 0.52)","#93a2b8","#ffb74d","#ff5c5c","#ff2e2e"],S=[1.15,1.3,1.8,2.2,2.5];function T(){let R=n.getBoundingClientRect();b=Math.max(200,Math.floor(R.width)),x=Math.max(200,Math.floor(R.height)),M=Math.min(2,window.devicePixelRatio||1),n.width=Math.floor(b*M),n.height=Math.floor(x*M),u.setTransform(M,0,0,M,0,0)}async function A(){return f||y||(y=(async()=>{try{let R=await fetch("/static/data/globe.json",{cache:"force-cache"}).then(j=>j.json()),I=await fetch("/static/data/globe.bin",{cache:"force-cache"}).then(j=>j.arrayBuffer()),P=Number(R.count)||0,F=new Float32Array(P),W=new Float32Array(P),V=new Int8Array(P),Y=new Float32Array(P),q=new Float32Array(P),J=new Float32Array(P),it=new DataView(I);for(let j=0;j<P;j++){let ot=j*9,Mt=it.getFloat32(ot,!0),oe=it.getFloat32(ot+4,!0);F[j]=Mt,W[j]=oe,V[j]=it.getInt8(ot+8);let X=Mt*pe,K=oe*pe,Z=Math.cos(X);Y[j]=Z*Math.sin(K),q[j]=Math.sin(X),J[j]=Z*Math.cos(K)}f={lat:F,lon:W,ccy:V,count:P,ux:Y,uy:q,uz:J},B()}catch{f=null}})()),y}function B(){N.clear();for(let P of h){if(P.lat==null||P.lon==null)continue;let F=N.get(P.currency);(!F||fe(P.impact)>fe(F.impact))&&N.set(P.currency,P)}let R=f?.count||0;if(L.length!==R?L=new Int8Array(R):L.fill(0),!f)return;let{ccy:I}=f;for(let P=0;P<R;P++){let F=I[P];if(F<0)continue;let W=N.get(xi[F]);W&&(L[P]=Math.max(1,fe(W.impact)))}}function O(R){let I=String(R||"").toLowerCase();return I==="high"?"high":I==="medium"?"medium":"low"}function H(){if(B(),l&&(l.textContent=`${h.length} events`),o.innerHTML="",!h.length){let I=document.createElement("div");I.className="factory-empty",I.textContent="No upcoming events in the feed right now. The globe still shows live country data.",o.appendChild(I);return}let R="";for(let I of h.slice(0,60)){let F=new Date(I.timestamp).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"});if(F!==R){R=F;let ot=document.createElement("div");ot.className="factory-day",ot.textContent=F,o.appendChild(ot)}let W=document.createElement("div");W.className=`factory-event ${O(I.impact)}`;let V=document.createElement("div");V.className="factory-event-time",V.textContent=Ve(I.timestamp);let Y=document.createElement("div");Y.className="factory-event-ccy",Y.textContent=I.currency||"\u2014";let q=document.createElement("div");q.className="factory-event-body";let J=document.createElement("div");J.className="factory-event-title",J.textContent=I.title;let it=document.createElement("div");it.className="factory-event-meta",it.textContent=`${I.impact||"Event"} \xB7 F ${I.forecast||"\u2014"} \xB7 P ${I.previous||"\u2014"}`;let j=document.createElement("div");j.className="factory-event-countdown",j.dataset.ts=String(I.timestamp),j.textContent=Ye(I.timestamp),q.append(J,it,j),W.append(V,Y,q),o.appendChild(W)}}function Q(){if(c.innerHTML="",!h.length)return;let R=h.slice(0,18),I=document.createDocumentFragment();for(let P=0;P<2;P++)for(let F of R){let W=document.createElement("span");W.className="factory-ticker-item";let V=String(F.impact||"").toLowerCase(),Y=V==="high"?"hi":V==="medium"?"md":"";W.innerHTML=`<b>${tt(F.currency||"\u2014")}</b><span>${tt(Ve(F.timestamp))}</span><span class="${Y}">${tt(F.impact||"")}</span><span>${tt(F.title)}</span><span>F ${tt(F.forecast||"\u2014")} \xB7 P ${tt(F.previous||"\u2014")}</span>`,I.appendChild(W)}c.appendChild(I)}function lt(){for(let R of o.querySelectorAll("[data-ts]")){let I=Number(R.dataset.ts);I&&(R.textContent=Ye(I))}}async function mt(){try{let R=await fetch("/api/factory",{cache:"no-store"});if(!R.ok)throw new Error("feed");let I=await R.json();h=(I.events||[]).filter(P=>Number.isFinite(Number(P.timestamp))),g=Date.now(),a&&(a.textContent=`${I.source||"ForexFactory"} \xB7 ${h.length}`),H(),Q()}catch{!h.length&&a&&(a.textContent="Feed unavailable \xB7 retrying")}}function Tt(R,I,P,F,W){let V=R*pe,Y=I*pe+w.yaw,q=Math.cos(V),J=q*Math.sin(Y),it=Math.sin(V),j=q*Math.cos(Y),ot=it*P-j*F,Mt=it*F+j*P;return{x:b/2+J*W,y:x*.5-ot*W,z:Mt}}function xt(R){if(v=0,!m)return;if(R-k<24){v=requestAnimationFrame(xt);return}k=R,w.dragging||(w.yaw+=.00115+w.vx,w.pitch+=w.vy,w.vx*=.94,w.vy*=.94,w.pitch=Math.max(-1.15,Math.min(1.15,w.pitch))),u.clearRect(0,0,b,x);let I=Math.min(b,x)*.37*w.zoom,P=b/2,F=x*.5,W=u.createRadialGradient(P,F,I*.1,P,F,I*1.35);W.addColorStop(0,"rgba(24, 58, 96, 0.42)"),W.addColorStop(.65,"rgba(15, 31, 52, 0.25)"),W.addColorStop(1,"rgba(6, 10, 16, 0)"),u.fillStyle=W,u.beginPath(),u.arc(P,F,I*1.35,0,Math.PI*2),u.fill(),u.strokeStyle="rgba(66, 126, 180, 0.22)",u.lineWidth=1,u.beginPath(),u.arc(P,F,I,0,Math.PI*2),u.stroke();let V=Math.cos(w.pitch),Y=Math.sin(w.pitch);for(let q of $)q.length=0;if(C=[],f){let{ux:q,uy:J,uz:it,count:j}=f,ot=Math.cos(w.yaw),Mt=Math.sin(w.yaw);for(let X=0;X<j;X++){let K=q[X],Z=J[X],dt=it[X],se=K*ot+dt*Mt,on=dt*ot-K*Mt,_n=Z*V-on*Y;if(Z*Y+on*V<=.015)continue;let Gn=L[X]||0;$[Gn].push(P+se*I,F-_n*I)}for(let X=0;X<$.length;X++){let K=$[X];if(!K.length)continue;u.fillStyle=z[X];let Z=S[X];u.beginPath();for(let dt=0;dt<K.length;dt+=2)u.rect(K[dt],K[dt+1],Z,Z);u.fill()}let oe=1+Math.sin(R/260)*.7;for(let[X,K]of N){if(K.lat==null||K.lon==null)continue;let Z=Tt(K.lat,K.lon,V,Y,I);if(Z.z<=0)continue;let dt=Mi[X]||"#ff5c5c",se=fe(K.impact);C.push({x:Z.x,y:Z.y,event:K}),u.strokeStyle=dt,u.globalAlpha=.8,u.lineWidth=1.2,u.beginPath(),u.arc(Z.x,Z.y,(se>=3?7:5)*oe,0,Math.PI*2),u.stroke(),u.globalAlpha=1,u.fillStyle=dt,u.beginPath(),u.arc(Z.x,Z.y,se>=3?2.6:2,0,Math.PI*2),u.fill(),u.font="9px ui-sans-serif, system-ui, sans-serif",u.textAlign="left",u.textBaseline="middle",u.fillStyle="rgba(210, 220, 238, 0.8)",u.fillText(X,Z.x+8,Z.y)}}v=requestAnimationFrame(xt)}function Yt(){T(),f||A(),v||(v=requestAnimationFrame(xt))}function Pe(){v&&cancelAnimationFrame(v),v=0}function Re(R){if(!d)return;let I=n.getBoundingClientRect(),P=R.clientX-I.left,F=R.clientY-I.top,W=null,V=16;for(let q of C){let J=Math.hypot(q.x-P,q.y-F);J<V&&(V=J,W=q)}if(!W||w.dragging){d.hidden=!0;return}let Y=W.event;d.innerHTML=`<strong>${tt(Y.currency)}</strong> \xB7 ${tt(Y.impact)}<br>${tt(Y.title)}<br>${tt(Ve(Y.timestamp))} \xB7 ${tt(Ye(Y.timestamp))} \xB7 F ${tt(Y.forecast||"\u2014")} / P ${tt(Y.previous||"\u2014")}`,d.style.left=`${Math.min(P+16,b-270)}px`,d.style.top=`${Math.min(F+14,x-90)}px`,d.hidden=!1}n.addEventListener("pointerdown",R=>{w.dragging=!0,w.lastX=R.clientX,w.lastY=R.clientY,w.vx=0,w.vy=0,n.setPointerCapture?.(R.pointerId)}),n.addEventListener("pointermove",R=>{if(w.dragging){let I=R.clientX-w.lastX,P=R.clientY-w.lastY;w.lastX=R.clientX,w.lastY=R.clientY,w.yaw+=I*.005,w.pitch=Math.max(-1.15,Math.min(1.15,w.pitch+P*.004)),w.vx=I*35e-5,w.vy=P*15e-5,d&&(d.hidden=!0)}else Re(R)});let At=()=>{w.dragging=!1,w.vx=Math.max(-.01,Math.min(.01,w.vx))};n.addEventListener("pointerup",At),n.addEventListener("pointerleave",()=>{At(),d&&(d.hidden=!0)}),n.addEventListener("wheel",R=>{R.preventDefault(),w.zoom=Math.max(.65,Math.min(2.6,w.zoom*Math.exp(-R.deltaY*.0012)))},{passive:!1});function ne(){m=!0,i.hidden=!1,document.body.classList.add("factory-open"),Yt(),mt(),A(),T(),r&&(r.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`)}function Nt(){m=!1,i.hidden=!0,document.body.classList.remove("factory-open"),Pe(),d&&(d.hidden=!0)}t?.addEventListener("click",ne),e?.addEventListener("click",Nt),i.addEventListener("mousedown",R=>{R.target===i&&Nt()}),window.addEventListener("keydown",R=>{R.key==="Escape"&&m&&Nt()}),new ResizeObserver(()=>{m&&(T(),f&&(v||(v=requestAnimationFrame(xt))))}).observe(n),setInterval(()=>{m&&(r&&(r.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`),lt(),Date.now()-g>6e4&&mt())},1e3),window.addEventListener("resize",()=>{m&&T()})}var p=i=>document.getElementById(i),An="pyview.snapshot.v1",ki=new Set(["candles","hollow","bars","line","area","heikin"]),Li=new Set(["summary","indicators","objects","watchlist","alerts","settings"]),mn="XAUUSD",gn="Gold / U.S. Dollar",Si={candles:"Candles",hollow:"Hollow candles",bars:"OHLC bars",line:"Line",area:"Area",heikin:"Heikin Ashi"},Ei=40,Ti=3e5,Ai=["6mo","1mo","3mo","1y","5d","1d","2y","5y","ytd","max"],Zt=/^[A-Za-z0-9.^=\-]{1,24}$/,Qe=new Set(["1m","5m","15m","30m","1h"]),Ni=150,Di=["XAUUSD","EURUSD","GBPUSD","USDJPY","BTC-USD"],kt="builtin:volume",be={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#089981",downColor:"#f23645",upBorderColor:"#089981",downBorderColor:"#f23645",upWickColor:"#089981",downWickColor:"#f23645",borderVisible:!0,wickVisible:!0,lineColor:"#2962ff",live:!1,chartShift:10,panelWidth:360},bn=260,Pi=720,Nn=i=>{let t=Math.max(bn,(typeof window>"u"?1280:window.innerWidth)-420),e=Math.min(Pi,t);return Math.min(Math.max(Math.round(Number(i)||360),bn),e)},Dn=i=>Math.min(Math.max(Math.round(Number(i)||0),0),60),E=new de(p("chart"),p("chart-overlay")),s={meta:null,symbol:mn,name:gn,interval:"1d",range:"6mo",candles:[],dataMeta:null,active:[],customs:[],results:[],errors:new Map,expanded:new Set,tab:"watchlist",instrument:{symbol:mn,name:gn,exchange:"FX",type:"Commodity"},settings:{...be},watchlist:[...Di],quotes:new Map,drawings:{},views:{},viewRestoredKey:null,alerts:[],overview:null,lastSummary:null,undoStack:[],redoStack:[],applyingHistory:!1,replay:null,token:0,liveTimer:null,liveInFlight:!1,livePrice:null,livePrevClose:null,liveBarTime:null,spot:null,spotStream:null,lastRefreshAt:0,quoteTimer:null,clockTimer:null,serverSaveTimer:null,statusText:"Connecting\u2026",renderStats:null,searchResults:[],searchIndex:-1,searchTimer:null,editingId:null,legacyShowVolume:!1},Ut=new Map,yn=new Map,Je=()=>typeof crypto<"u"&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;function at(i){return String(i).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function U(i,t=E.precision){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"\u2014"}function ve(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function Ri(i){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:5,maximumFractionDigits:5}):"\u2014"}function Qt(i){let t={time:[],open:[],high:[],low:[],close:[],volume:[]};for(let[e,n,o,l,a,r]of i)t.time.push(e),t.open.push(n),t.high.push(o),t.low.push(l),t.close.push(a),t.volume.push(r);return t}function et(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}function ut(){return s.meta?.intervals.find(i=>i.id===s.interval)?.label||s.interval}function Jt(){return s.meta?.intervals.find(i=>i.id===s.interval)?.ranges.find(i=>i.id===s.range)?.label||s.range}function wt(){return`${s.symbol}|${s.interval}`}var vn=0;function Pn(i=!1){let t=performance.now();if(!i&&t-vn<200)return;vn=t;let e=s.renderStats?` \xB7 draw ${s.renderStats.ms.toFixed(1)} ms`:"";p("status").textContent=`${s.statusText}${e}`}function pt(i){s.statusText=i,Pn(!0)}function Lt(i,t=!1){let e=p("chart-message");e.hidden=!1,e.textContent=i,e.classList.toggle("error",!!t)}function we(){let i=p("chart-message");i.hidden=!0,i.textContent="",i.classList.remove("error")}function wn(i){i?Lt("Loading chart\u2026"):p("chart-message").textContent==="Loading chart\u2026"&&we()}async function St(i){let t=await fetch(i),e=null;try{e=await t.json()}catch{e=null}if(!t.ok)throw new Error(e?.error||`Request failed (${t.status})`);return e}function Ii(i,t,e){let n=new Blob([i],{type:e}),o=URL.createObjectURL(n),l=document.createElement("a");l.href=o,l.download=t,document.body.appendChild(l),l.click(),l.remove(),setTimeout(()=>URL.revokeObjectURL(o),1e3)}function zi(i){try{let t=localStorage.getItem(i);return t?JSON.parse(t):null}catch{return null}}var Ct=i=>typeof i=="string"&&/^#[0-9a-f]{6}$/i.test(i);function Fi(){let i=zi(An);return i&&typeof i=="object"?i:null}function $i(i){if(!i||typeof i!="object")return!1;if(typeof i.symbol=="string"&&Zt.test(i.symbol)&&(s.symbol=i.symbol.toUpperCase()),typeof i.name=="string"&&i.name&&(s.name=i.name),i.instrument&&typeof i.instrument=="object"&&(s.instrument={symbol:s.symbol,name:i.instrument.name||s.name,exchange:i.instrument.exchange||"",type:i.instrument.type||""}),s.meta?.intervals.some(e=>e.id===i.interval)&&(s.interval=i.interval),s.meta?.intervals.find(e=>e.id===s.interval)?.ranges.some(e=>e.id===i.range)&&(s.range=i.range),i.settings&&typeof i.settings=="object"){s.settings={...be,...i.settings},ki.has(s.settings.chartType)||(s.settings.chartType="candles");for(let l of["background","gridColor","upColor","downColor","upBorderColor","downBorderColor","upWickColor","downWickColor","lineColor"])Ct(s.settings[l])||(s.settings[l]=be[l]);let e=i.settings;Object.prototype.hasOwnProperty.call(e,"upBorderColor")||(s.settings.upBorderColor=s.settings.upColor),Object.prototype.hasOwnProperty.call(e,"downBorderColor")||(s.settings.downBorderColor=s.settings.downColor),Object.prototype.hasOwnProperty.call(e,"upWickColor")||(s.settings.upWickColor=s.settings.upBorderColor),Object.prototype.hasOwnProperty.call(e,"downWickColor")||(s.settings.downWickColor=s.settings.downBorderColor);let n=s.settings.downColor.replace("#","");((.2126*parseInt(n.slice(0,2),16)+.7152*parseInt(n.slice(2,4),16)+.0722*parseInt(n.slice(4,6),16))/255<.12||s.settings.downColor===s.settings.upColor)&&(s.settings.downColor=be.downColor);for(let l of["logScale","showGrid","live","borderVisible","wickVisible"])s.settings[l]=!!s.settings[l];s.settings.chartShift=Dn(s.settings.chartShift),s.settings.panelWidth=Nn(i.settings.panelWidth),Object.prototype.hasOwnProperty.call(i.settings,"showVolume")&&(s.legacyShowVolume=!!i.settings.showVolume,delete s.settings.showVolume)}Array.isArray(i.active)&&(s.active=i.active.filter(e=>e&&e.id&&typeof e.code=="string"&&(e.pane==="overlay"||e.pane==="separate")).map(e=>({...e,hidden:!!e.hidden,inputs:e.inputs&&typeof e.inputs=="object"?e.inputs:{},styles:e.styles&&typeof e.styles=="object"?e.styles:{}})));for(let e of s.active){let n=vt.find(o=>o.id===(e.sourceId||e.id));n&&(e.id=n.id,e.sourceId=n.id,e.name=n.name,e.pane=n.pane,e.code=n.code,e.allowEmpty=n.allowEmpty)}if(s.legacyShowVolume&&!s.active.some(e=>e.id===kt)&&s.active.unshift(Ji()),s.legacyShowVolume=!1,Li.has(i.tab)&&(s.tab=i.tab),Array.isArray(i.watchlist)&&(s.watchlist=i.watchlist.filter(e=>typeof e=="string"&&Zt.test(e)).slice(0,15)),Array.isArray(i.alerts)&&(s.alerts=i.alerts.filter(e=>e&&Zt.test(String(e.symbol||""))).map(e=>({id:e.id||Je(),symbol:String(e.symbol).toUpperCase(),price:Number(e.price)||0,direction:e.direction==="below"?"below":"above",triggered:!!e.triggered,createdAt:Number(e.createdAt)||Date.now()})).slice(0,30)),Array.isArray(i.customs)&&(s.customs=i.customs.filter(e=>e&&e.id&&typeof e.code=="string")),i.drawings&&typeof i.drawings=="object"&&!Array.isArray(i.drawings)&&(s.drawings=i.drawings),i.views&&typeof i.views=="object"&&!Array.isArray(i.views)){s.views={};for(let[e,n]of Object.entries(i.views)){if(!n||typeof n!="object")continue;let o=Number(n.offset),l=Number(n.count);if(!Number.isFinite(o)||!Number.isFinite(l)||l<1)continue;let a=n.manualScale;s.views[e]={offset:o,count:l,manualScale:a&&Number.isFinite(Number(a.min))&&Number.isFinite(Number(a.max))?{min:Number(a.min),max:Number(a.max)}:null}}}return!0}function Bi(){return{savedAt:Date.now(),symbol:s.symbol,name:s.name,instrument:s.instrument,interval:s.interval,range:s.range,settings:s.settings,active:s.active,tab:s.tab,watchlist:s.watchlist,alerts:s.alerts,customs:s.customs,drawings:s.drawings,views:s.views}}function Et(){let i=Bi();try{localStorage.setItem(An,JSON.stringify(i))}catch{}clearTimeout(s.serverSaveTimer),s.serverSaveTimer=setTimeout(()=>{fetch("/api/workspace",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)}).catch(()=>{})},500)}var G=Et,Rn=Et,xn=null,je="",Ue=!1;function Oi(){if(Ue||!E.count)return;let i=E.getViewState(),t=JSON.stringify(i);t!==je&&(je=t,s.views[wt()]=i,clearTimeout(xn),xn=setTimeout(()=>Et(),700))}var tn=Et,qe=Et;async function Wi(){let i=Fi(),t=null;try{t=await St("/api/workspace")}catch{t=null}let e=t&&Object.keys(t).length&&Number(t.savedAt)||0,n=i&&Number(i.savedAt)||0,o=i&&n>e?i:e?t:i;return o&&$i(o),o&&o===i&&n>e&&Et(),!!o}function Hi(){return Qe.has(s.interval)?15e3:6e4}function Te(){p("tv-symbol").textContent=s.symbol,p("tv-symbol-sub").textContent=s.name||s.instrument?.name||""}function Mn(i,{preserveView:t=!1,fromCache:e=!1}={}){s.candles=i.candles,s.dataMeta=i,s.livePrice=null,s.livePrevClose=null,s.spot=null,s.liveBarTime=i.candles.length?i.candles[i.candles.length-1][0]:null;let n=wt();Ue=!0,E.setData(i.candles,{...i,intervalLabel:ut(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:t}),E.setDrawings(s.drawings[n]||[]),s.views[n]&&s.viewRestoredKey!==n&&(E.setViewState(s.views[n]),s.viewRestoredKey=n),Ue=!1,je=JSON.stringify(E.getViewState()),nt(),Wt(),Ht(),Vt(),ft(),In();let o=i.cached||e?"cache":`${Math.round(Number(i.fetchMs)||0)} ms`;pt(`${i.candles.length} bars \xB7 ${ut()} \xB7 ${Jt()} \xB7 ${o}`),Vi()}async function Ot({silent:i=!1,preserveView:t=!1,force:e=!1}={}){s.replay&&zt(!1);let n=++s.token,o=`${s.symbol}|${s.interval}|${s.range}`,l=Ut.get(o),a=l&&Date.now()-l.at<Hi();if(!e&&l){if(we(),Mn(l.data,{preserveView:t,fromCache:!0}),a)return}else i||wn(!0);we();try{let r=new URLSearchParams({symbol:s.symbol,interval:s.interval,range:s.range}),c=await St(`/api/history?${r}`);if(n!==s.token)return;Ut.set(o,{data:c,at:Date.now()}),Ut.size>Ei&&Ut.delete(Ut.keys().next().value),Mn(c,{preserveView:t||!!l})}catch(r){if(n!==s.token)return;l?pt("Refresh failed \xB7 showing cached chart"):(s.candles=[],s.dataMeta=null,E.setData([],{}),nt(),Wt(),Ht(),Vt(),ft(),Lt(r.message,!0),pt("Unable to load data"))}finally{n===s.token&&wn(!1)}}async function Vi(i=!1){let t=s.symbol,e=yn.get(t);if(!i&&e&&Date.now()-e.at<Ti){s.overview=e.data,ft();return}try{let n=await St(`/api/overview?symbol=${encodeURIComponent(t)}`);if(s.symbol!==t)return;yn.set(t,{data:n,at:Date.now()}),s.overview=n,n.name&&(!s.instrument?.name||s.instrument.name===s.symbol)&&(s.name=n.name),s.instrument&&(s.instrument={symbol:t,name:n.name||s.instrument.name||s.name,exchange:n.exchange||s.instrument.exchange||"",type:n.type||s.instrument.type||""}),Te(),ft()}catch{}}function Wt(){let i=p("quote-price"),t=p("quote-change"),e=p("quote-name");if(Te(),!s.candles.length){i.textContent="\u2014",t.textContent="",t.className="quote-change",e.textContent=s.name||s.symbol;return}let n=s.candles[s.candles.length-1],o=s.candles[s.candles.length-2]||n,l=Number.isFinite(s.livePrice)?s.livePrice:n[4],a=Number.isFinite(s.livePrevClose)?s.livePrevClose:o[4],r=l-a,c=a?r/a*100:0,d=r>=0?"+":"";i.textContent=U(l),t.textContent=`${d}${U(r)} (${d}${c.toFixed(2)}%)`,t.className=`quote-change ${r>=0?"up":"down"}`,e.textContent=[s.name||s.symbol,s.spot?.feed||s.instrument?.exchange,s.instrument?.type].filter(Boolean).join(" \xB7 ")}function Yi(){let i=String(s.spot?.marketState||"").toLowerCase();if(i==="open")return{open:!0,label:"Market open \xB7 live spot"};if(i==="closed")return{open:!1,label:"Market closed \xB7 last spot"};let t=String(s.instrument?.type||"").toLowerCase(),e=new Date;if(t.includes("crypto"))return{open:!0,label:"Market open \xB7 24/7"};if(t.includes("stock")||t.includes("equity")||t.includes("etf")||t.includes("index"))try{let a=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:!1}).formatToParts(e),r=h=>a.find(f=>f.type===h)?.value||"",c=r("weekday"),d=Number(r("hour"))*60+Number(r("minute")),u=!["Sat","Sun"].includes(c)&&d>=570&&d<960;return{open:u,label:u?"Market open":"Market closed"}}catch{return{open:!1,label:"Market hours in ET"}}let n=e.getUTCDay(),o=e.getUTCHours(),l=!(n===6||n===5&&o>=22||n===0&&o<22);return{open:l,label:l?"Market open":"Market closed"}}function ji(){if(!s.candles.length)return{};let i=c=>c>1e12?c:c*1e3,t=s.candles.map(c=>[i(c[0]),c[4]]),e=t[t.length-1][1],n=t[t.length-1][0],o=864e5,l=c=>{let d=null;for(let[u,h]of t)if(u<=c)d=h;else break;return d},a=c=>{let d=l(c);return d?(e/d-1)*100:null},r=new Date(n).getUTCFullYear();return{"1W":a(n-7*o),"1M":a(n-30*o),"3M":a(n-91*o),"6M":a(n-182*o),YTD:a(Date.UTC(r,0,1)),"1Y":a(n-365*o)}}function Ui(i){return Number.isFinite(i)?`${i>=0?"+":""}${i.toFixed(2)}%`:"\u2014"}function ft(){if(!p("detail-symbol"))return;let i=s.instrument||{},t=s.symbol;p("detail-symbol").textContent=t,p("detail-name").textContent=s.name||i.name||t,p("detail-type").textContent=i.type||"Instrument",p("detail-avatar").textContent=t.replace(/[^A-Z0-9]/g,"").slice(0,3)||t.slice(0,3);let e=Yi(),n=p("detail-badge");n.textContent=e.label,n.classList.toggle("open",e.open);let o=s.candles[s.candles.length-1],l=s.candles[s.candles.length-2],a=s.overview?.symbol===t?s.overview:null,r=[];o&&(r.push(["Open",U(o[1])]),r.push(["High",U(o[2])]),r.push(["Low",U(o[3])]),r.push(["Prev close",Number.isFinite(s.livePrevClose)?U(s.livePrevClose):a?U(a.previousClose):l?U(l[4]):"\u2014"]),r.push(["Volume",ve(o[5])])),a&&(r.push(["52 wk high",U(a.high52)]),r.push(["52 wk low",U(a.low52)]),r.push(["Avg vol 30D",ve(a.avgVolume30)])),p("detail-stats").innerHTML=r.map(([h,f])=>`<div class="tv-stat"><span>${at(h)}</span><span>${at(f)}</span></div>`).join("");let c=a?.performance||ji(),d=["1W","1M","3M","6M","YTD","1Y"];p("detail-performance").innerHTML=d.map(h=>[h,c[h]]).map(([h,f])=>`<div class="tv-perf-item ${Number.isFinite(f)?f>=0?"up":"down":""}"><b>${at(h)}</b><span>${Ui(f)}</span></div>`).join("");let u=s.lastSummary;if(u){let h=u.bias||"neutral";p("detail-technicals").innerHTML=`
      <div style="font-size:10px;color:#787b86">${u.buys} buy \xB7 ${u.sells} sell \xB7 ${u.neutrals} neutral</div>
      <span class="tv-tech-chip ${h}">${at(u.label)}</span>
      <button class="tv-tech-link" type="button" data-tech-tab="summary">More</button>`}else p("detail-technicals").innerHTML='<span style="color:#787b86;font-size:10.5px">Load data to run technicals.</span>'}function Cn(){let i=s.dataMeta?.timezone||"UTC",t="\u2014";try{let e=new Intl.DateTimeFormat("en-GB",{timeZone:i,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:!1}).formatToParts(new Date),n=o=>e.find(l=>l.type===o)?.value||"";t=`${n("hour")}:${n("minute")}:${n("second")}`}catch{t=new Date().toISOString().slice(11,19)}p("tv-clock").textContent=t,p("tv-tz").textContent=i.split("/").pop().replace(/_/g," ")}function te(){let i=p("alert-list");if(i){if(i.innerHTML="",!s.alerts.length){let t=document.createElement("li");t.className="empty",t.textContent="No alerts yet. Create one with the Alert button.",i.appendChild(t);return}for(let t of s.alerts){let e=document.createElement("li");e.className=`alert-row${t.triggered?" triggered":""}`;let n=document.createElement("div");n.className="alert-row-main";let o=document.createElement("strong");o.textContent=`${t.symbol} ${t.direction==="above"?"\u2265":"\u2264"} ${U(t.price)}`;let l=document.createElement("span");l.textContent=t.triggered?"Triggered":"Watching for a cross while this page is open",n.append(o,l);let a=document.createElement("span");a.className=`alert-state${t.triggered?" on":""}`,a.textContent=t.triggered?"Done":"Live";let r=document.createElement("button");r.type="button",r.className="icon-btn",r.title="Delete alert",r.textContent="\xD7",r.addEventListener("click",()=>{s.alerts=s.alerts.filter(c=>c.id!==t.id),G(),te()}),e.append(n,a,r),i.appendChild(e)}}}function kn(){let i=p("alert-modal");i.hidden=!1,p("alert-symbol").textContent=s.symbol;let t=s.candles[s.candles.length-1];p("alert-price").value=t?Number(t[4].toFixed(E.precision)):"",p("alert-price").focus(),p("alert-price").select()}function xe(){p("alert-modal").hidden=!0}function qi(){let i=Number(p("alert-price").value);if(!Number.isFinite(i)||i<=0){p("alert-price").focus();return}s.alerts.unshift({id:Je(),symbol:s.symbol,price:i,direction:p("alert-direction").value==="below"?"below":"above",triggered:!1,createdAt:Date.now()}),s.alerts=s.alerts.slice(0,30),G(),xe(),te(),ee("alerts");try{"Notification"in window&&Notification.permission==="default"&&Notification.requestPermission()}catch{}}function In(){let i=s.candles[s.candles.length-1];if(!i)return;let t=i[4],e=null;for(let o of s.alerts){if(o.symbol!==s.symbol||o.triggered)continue;(o.direction==="above"?t>=o.price:t<=o.price)&&(o.triggered=!0,e=e||o)}if(!e)return;G(),te();let n=`Alert: ${e.symbol} ${e.direction==="above"?"crossed above":"crossed below"} ${U(e.price)}`;Lt(n),setTimeout(()=>{p("chart-message").textContent===n&&we()},6e3);try{"Notification"in window&&Notification.permission==="granted"&&new Notification("PyView alert",{body:n})}catch{}}function Rt(){let i=s.replay;i&&(s.candles=i.full.slice(0,i.index+1),E.setData(s.candles,{...i.meta,intervalLabel:ut(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(s.drawings[wt()]||[]),nt(),Wt(),Ht(),Vt(),ft(),p("replay-label").textContent=`Replay ${i.index+1}/${i.full.length}`,p("replay-play").textContent=i.playing?"\u23F8":"\u25B6",pt(`Replay \xB7 ${ut()} \xB7 ${i.index+1}/${i.full.length} bars`))}function Xi(){if(s.candles.length<30){Lt("Load more bars before starting a replay.");return}s.replay={full:s.candles.slice(),meta:s.dataMeta,index:Math.max(20,Math.floor(s.candles.length*.55)),playing:!1,timer:null},p("replay-bar").hidden=!1,Rt()}function zt(i=!0){let t=s.replay;t&&(clearInterval(t.timer),s.replay=null,p("replay-bar").hidden=!0,p("replay-btn").classList.remove("active"),i&&(s.candles=t.full,s.dataMeta=t.meta,E.setData(t.full,{...t.meta,intervalLabel:ut(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(s.drawings[wt()]||[]),nt(),Wt(),Ht(),Vt(),ft(),pt(`${t.full.length} bars \xB7 ${ut()} \xB7 ${Jt()}`)))}function Zi(){let i=s.replay;if(i){if(i.playing){clearInterval(i.timer),i.playing=!1,Rt();return}i.index>=i.full.length-1||(i.playing=!0,i.timer=setInterval(()=>{s.replay&&(i.index<i.full.length-1?(i.index+=1,Rt()):(clearInterval(i.timer),i.playing=!1,Rt()))},650),Rt())}}function _i(){let i=s.replay;!i||i.index>=i.full.length-1||(i.index+=1,Rt())}function Ae(){p("undo-btn").disabled=!s.undoStack.length,p("redo-btn").disabled=!s.redoStack.length}function zn(){let i=s.undoStack.pop();i&&(s.redoStack.push({key:i.key,list:s.drawings[i.key]||[]}),s.applyingHistory=!0,s.drawings[i.key]=i.list,i.key===wt()&&E.setDrawings(i.list),s.applyingHistory=!1,tn(),Ae())}function Xe(){let i=s.redoStack.pop();i&&(s.undoStack.push({key:i.key,list:s.drawings[i.key]||[]}),s.applyingHistory=!0,s.drawings[i.key]=i.list,i.key===wt()&&E.setDrawings(i.list),s.applyingHistory=!1,tn(),Ae())}function Fn(){let i=p("interval-buttons");i.innerHTML="";for(let t of s.meta?.intervals||[]){let e=document.createElement("button");e.type="button",e.className=`seg${t.id===s.interval?" active":""}`,e.textContent=t.label,e.addEventListener("click",()=>Ki(t.id)),i.appendChild(e)}p("interval-label").textContent=ut(),Ne()}function Ne(){p("charttype-label").textContent=Si[s.settings.chartType]||"Candles";for(let i of document.querySelectorAll("#charttype-menu [data-charttype]"))i.classList.toggle("active",i.dataset.charttype===s.settings.chartType)}function en(){let i=s.meta?.intervals.find(e=>e.id===s.interval),t=p("range-buttons");t.innerHTML="";for(let e of i?.ranges||[]){let n=document.createElement("button");n.type="button",n.className=`seg${e.id===s.range?" active":""}`,n.textContent=e.label,n.addEventListener("click",()=>Qi(e.id)),t.appendChild(n)}}function Gi(i){for(let t of Ai)if(i.ranges.some(e=>e.id===t))return t;return i.ranges[i.ranges.length-1]?.id}function Ki(i){if(p("interval-menu").hidden=!0,s.interval===i)return;let t=s.meta?.intervals.find(e=>e.id===i);t&&(s.replay&&zt(!1),s.interval=i,t.ranges.some(e=>e.id===s.range)||(s.range=Gi(t)),Fn(),en(),G(),De(),Ot())}function Qi(i){s.range!==i&&(s.replay&&zt(!1),s.range=i,en(),G(),Ot())}function Ji(){let i=vt.find(t=>t.id===kt);return{id:kt,sourceId:kt,name:i?.name||"Volume",pane:i?.pane||"separate",code:i?.code||"",allowEmpty:!0,inputs:{},hidden:!1}}function nt(){s.errors=new Map,s.results=[];let i=s.active.find(n=>n.id===kt);if(E.setVolumeVisible(!!(i&&!i.hidden)),!s.candles.length){E.setIndicators([]),Gt(),ct();return}let t=Qt(s.candles),e=[];for(let n of s.active){if(n.id===kt)continue;let o=vt.find(a=>a.id===(n.sourceId||n.id)),l=jt({...n,allowEmpty:n.allowEmpty??o?.allowEmpty},t,n.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(l.id=n.id,no(l,n.styles),s.results.push(l),!l.ok){s.errors.set(n.id,l.error);continue}n.hidden||e.push(l)}E.setIndicators(e),Gt(),ct()}function to(i){s.active.some(t=>t.id===i.id)||(s.active.push({id:i.id,sourceId:i.sourceId||i.id,name:i.name,pane:i.pane,code:i.code,allowEmpty:i.allowEmpty,inputs:{},hidden:!1}),G(),nt(),$t(),ee("indicators"))}function nn(i){s.active=s.active.filter(t=>t.id!==i),s.expanded.delete(i),Ft===i&&Xt(),G(),nt(),$t()}function $n(i){let t=s.active.find(e=>e.id===i);t&&(t.hidden=!t.hidden,G(),nt())}function _t(i,t,e,n="number"){let o=s.active.find(l=>l.id===i);o&&(o.inputs=o.inputs||{},n==="bool"?o.inputs[t]=!!e:n==="string"?o.inputs[t]=String(e):e===""||!Number.isFinite(Number(e))?delete o.inputs[t]:o.inputs[t]=Number(e),G(),nt())}var Ft=null;function eo(i){let t=s.results.find(o=>o.id===i);if(t?.ok&&t.inputs?.length)return t.inputs;let e=s.active.find(o=>o.id===i);if(!e||!s.candles.length)return[];let n=jt({...e,allowEmpty:!0},Qt(s.candles),e.inputs||{},{meta:s.dataMeta||{},precision:E.precision});return n.ok?n.inputs:[]}function Me(){let i=p("indicator-modal-body");i.innerHTML="";let t=s.active.find(a=>a.id===Ft);if(!t)return;p("indicator-modal-title").textContent=t.name;let e=eo(t.id),n=s.results.find(a=>a.id===t.id);if(!e.length){let a=document.createElement("p");a.className="panel-note",a.textContent="This indicator has no editable inputs.",i.appendChild(a)}let o=document.createElement("div");o.className="indicator-modal-grid";for(let a of e){let r=document.createElement("label");r.className="indicator-modal-field";let c=document.createElement("span");c.textContent=a.label;let d=t.inputs?.[a.label];if(a.type==="bool"){let u=document.createElement("input");u.type="checkbox",u.checked=!!(d??a.default),u.addEventListener("change",()=>{_t(t.id,a.label,u.checked,"bool"),Me()}),r.classList.add("switch-row"),r.append(c,u)}else{let u=document.createElement("input");u.type=a.type==="string"?"text":"number",u.type==="number"&&(u.step="any"),u.value=d??a.default??"";let h=()=>{_t(t.id,a.label,u.value,a.type),Me()};u.addEventListener("change",h),u.addEventListener("keydown",f=>{f.key==="Enter"&&h()}),r.append(c,u)}o.appendChild(r)}e.length&&i.appendChild(o),io(i,t,n);let l=document.createElement("p");l.className="panel-note",l.textContent="Changes apply to the chart immediately and are saved with the workspace.",i.appendChild(l)}function Bn(i){return i?.styles&&typeof i.styles=="object"?i.styles:{}}function no(i,t){if(!i?.ok||!t)return i;for(let n of i.plots||[]){let o=t[n.title];if(!o||typeof o!="object")continue;n.type==="histogram"?(Ct(o.colorUp)&&(n.colorUp=o.colorUp),Ct(o.colorDown)&&(n.colorDown=o.colorDown)):Ct(o.color)&&(n.color=o.color);let l=Number(o.width);Number.isFinite(l)&&(n.width=Math.min(Math.max(l,.5),8))}let e=t["*"];if(e&&typeof e=="object"){let n=Ct(e.color)?e.color:null,o=Number(e.width),l=Number.isFinite(o)?Math.min(Math.max(o,.5),8):null;for(let a of i.boxes||[])n&&(a.color=n,a.border&&(a.border=n)),l!=null&&(a.borderWidth=l);for(let a of i.lines||[])n&&(a.color=n),l!=null&&(a.width=l);for(let a of i.levels||[])n&&(a.color=n)}return i}function Ln(i,t,e,n){let o=s.active.find(r=>r.id===i);if(!o)return;let l={...Bn(o)},a={...l[t]||{}};if(e==="width"){let r=Number(n);if(!Number.isFinite(r))return;a.width=Math.min(Math.max(r,.5),8)}else if(Ct(n))a[e]=n;else return;l[t]=a,o.styles=l,G(),nt(),Me()}function io(i,t,e){if(!e?.ok)return;let n=Array.isArray(e.plots)?e.plots:[],o=Array.isArray(e.boxes)?e.boxes:[],l=Array.isArray(e.lines)?e.lines:[],a=Array.isArray(e.levels)?e.levels:[];if(!n.length&&!o.length&&!l.length&&!a.length)return;let r=document.createElement("div");r.className="indicator-style-head",r.textContent=n.length?"Plots":"Lines & boxes",i.appendChild(r);let c=document.createElement("div");c.className="indicator-modal-grid";let d=Bn(t),u=(m,v)=>{let g=document.createElement("label");g.className="indicator-modal-field";let y=document.createElement("span");y.textContent=m,g.append(y,v),c.appendChild(g)},h=(m,v,g,y)=>{let b=document.createElement("input");b.type="color",b.value=Ct(y)?y:"#4c9aff",b.addEventListener("change",()=>Ln(t.id,m,g,b.value)),u(v,b)},f=(m,v,g)=>{let y=document.createElement("input");y.type="number",y.step="0.1",y.min="0.5",y.max="8",y.value=String(g),y.addEventListener("change",()=>Ln(t.id,m,"width",y.value)),u(v,y)};for(let m of n){let v=d[m.title]||{};if(m.type==="histogram"){h(m.title,`${m.title} up`,"colorUp",v.colorUp||m.colorUp),h(m.title,`${m.title} down`,"colorDown",v.colorDown||m.colorDown);continue}h(m.title,m.title,"color",v.color||m.color),f(m.title,`${m.title} width`,v.width??m.width??1.5)}if(!n.length){let m=d["*"]||{},v=o[0]||a[0]||l[0]||{};h("*","Color","color",m.color||v.color),f("*","Line width",m.width??l[0]?.width??o[0]?.borderWidth??1)}i.appendChild(c)}function Ze(i){let t=s.active.find(e=>e.id===i);t&&(Ft=i,p("indicator-modal-visible").checked=!t.hidden,Me(),p("indicator-modal").hidden=!1)}function Xt(){Ft=null,p("indicator-modal").hidden=!0}var ht=null,oo=[{key:"entry",label:"Entry price"},{key:"target",label:"Profit level"},{key:"stop",label:"Stop level"}],so=[{key:"accountSize",label:"Account size",digits:2},{key:"riskPercent",label:"Risk %",digits:2},{key:"lotSize",label:"Lot size",digits:4},{key:"leverage",label:"Leverage",digits:2},{key:"qtyPrecision",label:"QTY precision",digits:0}];function On(i){return i?i.type==="longpos"?"Long position":i.type==="shortpos"?"Short position":i.type==="frvp"?"Fixed range volume profile":i.type==="hline"?"Horizontal line":i.type==="trendline"?"Trend line":i.type==="rect"?"Rectangle":i.type==="fib"?"Fib retracement":i.type==="measure"?"Measure":"Drawing":"Object"}function Wn(){let i=p("drawing-modal-body"),t=ht?E.getDrawing(ht):null;if(i.innerHTML="",!t)return;p("drawing-modal-title").textContent=On(t);let e=t.type==="longpos"||t.type==="shortpos",n=e?E.positionLevels(t):null,o=e?E.positionSettings(t):null,l=t.settings||{},a=document.createElement("div");a.className="indicator-modal-grid";let r=g=>{E.updateDrawing(t.id,g),Wn()},c=(g,y,b="indicator-modal-field")=>{let x=document.createElement("label");x.className=b;let M=document.createElement("span");M.textContent=g,x.append(M,y),a.appendChild(x)},d=(g,y,b,x)=>{let M=document.createElement("input");M.type="number",M.step=b,M.value=y,M.addEventListener("change",()=>x(M.value)),M.addEventListener("keydown",C=>{C.key==="Enter"&&x(M.value)}),c(g,M)},u=(g,y,b)=>{let x=document.createElement("input");x.type="text",x.value=y,x.addEventListener("change",()=>b(x.value)),x.addEventListener("keydown",M=>{M.key==="Enter"&&b(x.value)}),c(g,x)},h=(g,y,b)=>{let x=document.createElement("input");x.type="checkbox",x.checked=y,x.addEventListener("change",()=>b(x.checked)),c(g,x,"indicator-modal-field switch-row")},f=(g,y,b,x)=>{let M=document.createElement("select");for(let[C,k]of b){let L=document.createElement("option");L.value=C,L.textContent=k,M.appendChild(L)}M.value=y,M.addEventListener("change",()=>x(M.value)),c(g,M)},m=(g,y,b)=>{let x=document.createElement("input");x.type="color",x.value=y,x.addEventListener("change",()=>b(x.value)),c(g,x,"indicator-modal-field color-field")};if(e&&n&&o){let g=Number.isFinite(E.precision)?E.precision:5;for(let b of oo){let x=n[b.key];d(b.label,Number.isFinite(x)?x.toFixed(g):"","any",M=>r({levels:{[b.key]:Number(M)}}))}for(let b of so)d(b.label,String(o[b.key]??""),String(1/10**b.digits),x=>r({settings:{[b.key]:Number(x)}}));m("Profit color",l.profitColor||s.settings.upColor,b=>r({settings:{profitColor:b}})),m("Loss color",l.lossColor||s.settings.downColor,b=>r({settings:{lossColor:b}})),m("Entry line color",l.entryColor||"#dfe4ee",b=>r({settings:{entryColor:b}})),d("Line width",String(l.lineWidth??1),"0.1",b=>r({settings:{lineWidth:Math.max(.5,Math.min(8,Number(b)||1))}})),h("Show labels",l.showLabels!==!1,b=>r({settings:{showLabels:b}}));let y=E.positionMetrics(t);if(y){let b=document.createElement("p");b.className="panel-note",b.textContent=`Qty ${y.qty.toFixed(y.settings.qtyPrecision)} \xB7 risk/reward 1:${y.rr.toFixed(2)} \xB7 target ${y.pnlAt(y.levels.target)>=0?"+":""}${y.pnlAt(y.levels.target).toFixed(2)}`,i.appendChild(a),i.appendChild(b);return}}if(t.type==="frvp"){let g=E.frvpSettings(t);d("Rows",String(g.rows),"1",x=>r({settings:{rows:Math.max(4,Math.min(200,Number(x)||24))}})),d("Value area %",String(g.valueArea),"1",x=>r({settings:{valueArea:Math.max(10,Math.min(95,Number(x)||70))}})),f("Placement",g.placement==="left"?"left":"right",[["right","Right"],["left","Left"]],x=>r({settings:{placement:x}})),d("Width %",String(g.width),"1",x=>r({settings:{width:Math.max(5,Math.min(100,Number(x)||100))}})),h("Show POC",g.showPoc!==!1,x=>r({settings:{showPoc:x}})),h("Show value area",g.showValueArea!==!1,x=>r({settings:{showValueArea:x}})),h("Show level labels",g.showLabels!==!1,x=>r({settings:{showLabels:x}})),h("Show traded volume",g.showValues===!0,x=>r({settings:{showValues:x}})),m("Profile color",g.profileColor,x=>r({settings:{profileColor:x}})),m("POC color",g.pocColor,x=>r({settings:{pocColor:x}})),m("Value area color",g.vaColor,x=>r({settings:{vaColor:x}})),i.appendChild(a);let y=E.volumeProfile(t);if(y){let x=document.createElement("p");x.className="panel-note",x.textContent=`POC ${y.pocPrice.toFixed(E.precision)} \xB7 VAH ${y.vah.toFixed(E.precision)} \xB7 VAL ${y.val.toFixed(E.precision)} \xB7 ${Math.round(y.total).toLocaleString("en-US")} traded`,i.appendChild(x)}let b=document.createElement("p");b.className="panel-note",b.textContent="Drag the left or right edge on the chart to change the profiled range; drag the body to move it.",i.appendChild(b);return}if(!e){m("Color",l.color||"#f0b90b",b=>r({settings:{color:b}})),d("Line width",String(l.lineWidth??1.4),"0.1",b=>r({settings:{lineWidth:Math.max(.5,Math.min(8,Number(b)||1.4))}})),f("Line style",l.lineStyle||"solid",[["solid","Solid"],["dashed","Dashed"],["dotted","Dotted"]],b=>r({settings:{lineStyle:b}}));let g=Number.isFinite(E.precision)?E.precision:5,y=t.p1||{};if(d("Start price",Number.isFinite(y.price)?y.price.toFixed(g):"","any",b=>r({points:{p1:{price:Number(b)}}})),d("Start bar index",String(Math.round(Number(y.index)||0)),"1",b=>r({points:{p1:{index:Number(b)}}})),t.p2){let b=t.p2;d("End price",Number.isFinite(b.price)?b.price.toFixed(g):"","any",x=>r({points:{p2:{price:Number(x)}}})),d("End bar index",String(Math.round(Number(b.index)||0)),"1",x=>r({points:{p2:{index:Number(x)}}}))}}t.type==="fib"&&(u("Levels (0\u20131, comma separated)",E.fibLevels(t).join(", "),g=>{let y=String(g).split(/[,\s]+/).map(Number).filter(b=>Number.isFinite(b)&&b>=0&&b<=1);r({settings:{levels:y.length?y:null}})}),h("Show level prices",l.showLabels!==!1,g=>r({settings:{showLabels:g}}))),i.appendChild(a);let v=document.createElement("p");v.className="panel-note",v.textContent=e?"Drag the entry, target and stop lines on the chart, or type exact prices here.":"Drag an endpoint handle to stretch the drawing, drag its body to move it, or type exact prices and bar indexes here.",i.appendChild(v)}function Ce(i){let t=E.getDrawing(i);t&&(ht=i,p("drawing-modal-lock").checked=!!t.locked,Wn(),p("drawing-modal").hidden=!1)}function me(){ht=null,p("drawing-modal").hidden=!0}function Gt(){let i=p("active-list"),t=s.active.filter(e=>e.hidden).length;if(p("active-count").textContent=`${s.active.length}${t?` (${t} hidden)`:""}`,i.innerHTML="",!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators yet. Add one from the library.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(g=>g.id===e.id),o=s.errors.get(e.id),l=s.expanded.has(e.id),a=document.createElement("li");a.className=`active-item${o?" error":""}`;let r=document.createElement("div");r.className="active-row";let c=document.createElement("div");c.className="list-main";let d=document.createElement("span");d.className="list-name",d.textContent=e.name;let u=document.createElement("span");u.className="list-meta",o?(u.textContent=o,u.style.color="#ff8f8c"):u.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}`,c.append(d,u),c.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),Gt()});let h=document.createElement("div");h.className="active-controls";let f=document.createElement("button");f.type="button",f.className=`icon-btn tiny${e.hidden?"":" active"}`,f.title=e.hidden?"Show indicator":"Hide indicator",f.textContent=e.hidden?"\u25CB":"\u25C9",f.addEventListener("click",()=>$n(e.id));let m=document.createElement("button");m.type="button",m.className=`icon-btn tiny${l?" active":""}`,m.title="Indicator settings",m.textContent=l?"\u25BE":"\u25B8",m.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),Gt()});let v=document.createElement("button");if(v.type="button",v.className="icon-btn tiny",v.title="Remove indicator",v.textContent="\xD7",v.addEventListener("click",()=>nn(e.id)),h.append(f,m,v),r.append(c,h),a.appendChild(r),l){let g=document.createElement("div");g.className="active-settings";let y=n?.ok?n.inputs:[];if(y.length)for(let b of y){let x=document.createElement("label");x.className="indicator-input";let M=document.createElement("span");M.textContent=b.label;let C=e.inputs?.[b.label];if(b.type==="bool"){let k=document.createElement("input");k.type="checkbox",k.checked=!!(C??b.default),k.addEventListener("change",()=>_t(e.id,b.label,k.checked,"bool")),M.prepend(k),x.appendChild(M)}else if(b.type==="string"){let k=document.createElement("input");k.type="text",k.value=C??b.default??"",k.addEventListener("change",()=>_t(e.id,b.label,k.value,"string")),x.append(M,k)}else{let k=document.createElement("input");k.type="number",k.step="any",k.value=C??b.default??"",k.addEventListener("change",()=>_t(e.id,b.label,k.value)),x.append(M,k)}g.appendChild(x)}else{let b=document.createElement("div");b.className="active-empty-settings",b.textContent="This script has no editable inputs.",g.appendChild(b)}a.appendChild(g)}i.appendChild(a)}}function ct(){ao(),lo()}function It(i,t,e){let n=document.createElement("button");return n.type="button",n.className="icon-btn tiny",n.title=t,n.textContent=i,n.addEventListener("click",e),n}function ao(){let i=p("objects-indicator-list");if(!i)return;i.innerHTML="";let t=p("objects-indicator-count");if(t&&(t.textContent=String(s.active.length)),!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators on the chart.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(u=>u.id===e.id),o=n?.ok&&n.plots?.length||0,l=document.createElement("li");l.className="list-item object-row";let a=document.createElement("div");a.className="list-main";let r=document.createElement("span");r.className="list-name",r.textContent=e.name;let c=document.createElement("span");c.className="list-meta",c.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}${o?` \xB7 ${o} plot${o===1?"":"s"}`:""}`,a.append(r,c),a.addEventListener("click",()=>Ze(e.id));let d=document.createElement("div");d.className="list-actions",d.append(It(e.hidden?"\u25CB":"\u25C9","Show or hide indicator",()=>$n(e.id)),It("\u22EF","Indicator settings",()=>Ze(e.id)),It("\xD7","Remove indicator",()=>nn(e.id))),l.append(a,d),i.appendChild(l)}}function lo(){let i=p("objects-drawing-list");if(!i)return;i.innerHTML="";let t=E.getDrawings(),e=p("objects-drawing-count");if(e&&(e.textContent=String(t.length)),!t.length){let n=document.createElement("li");n.className="empty",n.textContent="No drawings on this chart.",i.appendChild(n);return}for(let n of t){let o=document.createElement("li");o.className=`list-item object-row${n.locked?" locked":""}`;let l=document.createElement("div");l.className="list-main";let a=document.createElement("span");a.className="list-name",a.textContent=On(n);let r=document.createElement("span");r.className="list-meta",r.textContent=n.locked?"Locked \xB7 open to edit properties":"Tap to edit",l.append(a,r),l.addEventListener("click",()=>{E.selectDrawing(n.id),Ce(n.id)});let c=document.createElement("div");c.className="list-actions",c.append(It(n.locked?"\u{1F512}":"\u{1F513}",n.locked?"Unlock drawing":"Lock drawing",()=>{E.setDrawingLocked(n.id,!n.locked),ct()}),It("\u29C9","Duplicate drawing",()=>{let d=E.duplicateDrawing(n.id);d&&Ce(d),ct()}),It("\xD7","Remove drawing",()=>{E.removeDrawing(n.id),ct()})),o.append(l,c),i.appendChild(o)}}function ro(){return[...vt.map(i=>({...i,custom:!1})),...s.customs.map(i=>({...i,custom:!0}))]}function $t(){let i=p("library-list");i.innerHTML="";for(let t of ro()){let e=s.active.some(d=>d.id===t.id),n=document.createElement("li");n.className="list-item";let o=document.createElement("div");o.className="list-main";let l=document.createElement("span");l.className="list-name",l.textContent=t.name;let a=document.createElement("span");a.className="list-meta",a.textContent=`${t.custom?"Custom script":"Built-in"} \xB7 ${t.pane==="separate"?"separate pane":"on price"}`,o.append(l,a);let r=document.createElement("div");if(r.className="list-actions",t.custom){let d=document.createElement("button");d.type="button",d.className="btn small ghost",d.textContent="Edit",d.addEventListener("click",()=>Vn(t)),r.appendChild(d);let u=document.createElement("button");u.type="button",u.className="icon-btn",u.title="Delete script",u.textContent="\xD7",u.addEventListener("click",()=>co(t)),r.appendChild(u)}let c=document.createElement("button");c.type="button",c.className="btn small",c.textContent=e?"Added":"Add",c.disabled=e,c.addEventListener("click",()=>to(t)),r.appendChild(c),n.append(o,r),i.appendChild(n)}}function co(i){let t=s.active.some(e=>e.id===i.id);t&&!window.confirm(`"${i.name}" is on the chart. Remove it everywhere?`)||(s.customs=s.customs.filter(e=>e.id!==i.id),Rn(),t&&(s.active=s.active.filter(e=>e.id!==i.id),G(),nt()),s.editingId===i.id&&Yn(),$t())}function Kt(){let i=p("indicator-code").value;p("code-highlight").innerHTML=uo(i)||" ";let t=i.split(`
`).length,e=[];for(let n=1;n<=t;n++)e.push(n);p("line-numbers").textContent=e.join(`
`),Hn()}function Hn(){let i=p("indicator-code"),t=p("code-highlight");t.scrollTop=i.scrollTop,t.scrollLeft=i.scrollLeft,p("line-numbers").scrollTop=i.scrollTop}var Sn=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|true|false|null|new|throw|typeof|of|in|break|continue)\b)|(\b(?:candles|ta|input|plot|area|histogram|levels|hline|indicator|marker)\b)|(\b(?:sma|ema|wma|rma|rsi|stdev|bbands|macd|atr|adx|obv|highest|lowest|donchian|supertrend|vwap|stochastic|roc|change|crossover|crossunder|add|subtract|multiply|scale|last)\b)/g;function uo(i){let t="",e=0;Sn.lastIndex=0;let n;for(;n=Sn.exec(i);){t+=at(i.slice(e,n.index));let o=n[1]?"tok-com":n[2]?"tok-str":n[3]?"tok-num":n[4]?"tok-kw":n[5]?"tok-api":"tok-fn";t+=`<span class="${o}">${at(n[0])}</span>`,e=n.index+n[0].length}return t+=at(i.slice(e)),t}function Vn(i=null){s.editingId=i?.id??null,p("editor").classList.add("open"),p("editor-title").textContent=i?"Edit script":"New script",p("indicator-name").value=i?.name??"My indicator",p("indicator-pane").value=i?.pane==="separate"?"separate":"overlay",p("indicator-code").value=i?.code??He,p("editor-error").hidden=!0,Kt(),p("editor").scrollIntoView({block:"nearest"})}function Yn(){s.editingId=null,p("editor").classList.remove("open"),p("editor-error").hidden=!0}function ho(){return{id:s.editingId||`custom:${Je()}`,name:(p("indicator-name").value||"Untitled indicator").trim(),pane:p("indicator-pane").value==="separate"?"separate":"overlay",code:p("indicator-code").value,inputs:{}}}function En(i){let t=p("editor-error");t.hidden=!1,t.textContent=i}function _e(i){if(!s.candles.length){En("Load chart data before running an indicator.");return}let t=ho(),e=jt(t,Qt(s.candles),t.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(!e.ok){En(e.error);return}if(p("editor-error").hidden=!0,i){let l=s.customs.find(r=>r.id===t.id),a={id:t.id,name:t.name,pane:t.pane,code:t.code};l?Object.assign(l,a):s.customs.push(a),s.editingId=t.id,Rn(),$t()}else s.editingId||(s.editingId=t.id);let n=s.active.findIndex(l=>l.id===t.id),o={id:t.id,sourceId:t.id,name:t.name,pane:t.pane,code:t.code,inputs:s.active[n]?.inputs||{},hidden:s.active[n]?.hidden||!1};n>=0?s.active[n]=o:s.active.push(o),G(),nt(),$t(),pt(`Applied "${t.name}"`)}function po(i){let t=p("indicator-code"),e=t.selectionStart,n=t.selectionEnd,o=t.value.slice(0,e),l=t.value.slice(n),a=o&&!o.endsWith(`
`)?`
`:"";t.value=`${o}${a}${i}${l}`;let r=e+a.length+i.length;t.selectionStart=t.selectionEnd=r,t.focus(),Kt()}var fo={input:`const length = input.number('Length', 14)
`,plot:`plot(ta.sma(candles.close, 20), { title: 'SMA 20', color: '#f2c14e', width: 2 })
`,histogram:`histogram(ta.macd(candles.close).histogram, { title: 'Histogram' })
`,levels:`levels([30, 70])
`,marker:`marker(candles.close.length - 1, { text: 'signal', color: '#26a69a', position: 'below' })
`},mo={currency:"FOREX",forex:"FOREX",commodity:"COMMODITIES",futures:"COMMODITIES",index:"INDICES",cryptocurrency:"CRYPTO",crypto:"CRYPTO",equity:"STOCKS",etf:"STOCKS"},go=["FOREX","COMMODITIES","INDICES","CRYPTO","STOCKS","OTHER"];function bo(i){return mo[String(i.type||"").toLowerCase()]||"OTHER"}function ke(){let i=p("search-overlay");i.hidden=!1;let t=p("symbol-input");t.value="",t.focus(),Ge()}function Le(){p("search-overlay").hidden=!0,Mo()}function yo(){let i=p("symbol-input"),t=p("search-results");i.addEventListener("input",()=>{clearTimeout(s.searchTimer);let e=i.value.trim();if(!e){Ge();return}s.searchTimer=setTimeout(()=>wo(e),160)}),i.addEventListener("focus",()=>{i.value.trim()||Ge()}),i.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(e.preventDefault(),!s.searchResults.length)return;let n=e.key==="ArrowDown"?1:-1;s.searchIndex=(s.searchIndex+n+s.searchResults.length)%s.searchResults.length,xo()}else if(e.key==="Enter"){if(e.preventDefault(),!i.value.trim()&&s.searchIndex<0)return;let n=vo();n?Se(n):Co()}else e.key==="Escape"&&Le()}),p("search-overlay").addEventListener("mousedown",e=>{e.target===p("search-overlay")&&Le()}),t.addEventListener("mousedown",e=>{let n=e.target.closest(".search-item");if(!n)return;e.preventDefault();let o=s.searchResults[Number(n.dataset.index)];o&&Se(o)})}function vo(){if(s.searchIndex>=0)return s.searchResults[s.searchIndex];let i=p("symbol-input").value.trim().toUpperCase();return i&&s.searchResults.find(e=>{let n=String(e.symbol||"").toUpperCase();return n===i||n===`${i}=X`||n.replace(/=X$/,"")===i})||s.searchResults[0]}function Ge(){s.searchResults=(s.meta?.popular||[]).map(i=>({...i,type:i.type||""})),s.searchIndex=-1,Ke(s.searchResults,"Popular symbols")}async function wo(i){try{let t=await St(`/api/search?q=${encodeURIComponent(i)}`);if(p("symbol-input").value.trim()!==i)return;s.searchResults=t.results||[],s.searchIndex=-1,Ke(s.searchResults,`No matches for \u201C${i}\u201D`)}catch{s.searchResults=[],Ke([],"Search unavailable")}}function Ke(i,t){let e=p("search-results");if(e.innerHTML="",!i.length){let a=document.createElement("div");a.className="search-empty",a.textContent=t,e.appendChild(a),e.hidden=!1;return}let n=new Map;i.forEach((a,r)=>{let c=bo(a);n.has(c)||n.set(c,[]),n.get(c).push({result:a,index:r})});let o=p("symbol-input").value.trim(),l=go.filter(a=>n.has(a));if(o){let a=r=>Math.min(...n.get(r).map(c=>c.index));l.sort((r,c)=>a(r)-a(c))}for(let a of l){let r=n.get(a),c=document.createElement("div");c.className="search-group",c.textContent=a,e.appendChild(c);for(let{result:d,index:u}of r){let h=document.createElement("div");h.className="search-item",h.dataset.index=String(u);let f=document.createElement("span");f.className="search-symbol",f.textContent=d.symbol,String(d.symbol).toUpperCase()===s.symbol&&(f.textContent=`${d.symbol} \u2713`);let m=document.createElement("span");m.className="search-name",m.textContent=d.name||"";let v=document.createElement("span");if(v.className="search-exchange",v.textContent=d.exchange||"",d.type){let g=document.createElement("span");g.className="search-type",g.textContent=d.type,v.appendChild(g)}h.append(f,m,v),e.appendChild(h)}}e.hidden=!1,e.scrollTop=0}function xo(){[...document.querySelectorAll(".search-item")].forEach((t,e)=>{t.classList.toggle("active",e===s.searchIndex),e===s.searchIndex&&t.scrollIntoView({block:"nearest"})})}function Mo(){p("search-results").hidden=!0,s.searchResults=[],s.searchIndex=-1}function Co(){let i=p("symbol-input").value.trim().toUpperCase();if(!Zt.test(i)){Lt("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.",!0);return}Se({symbol:i,name:i})}function Se(i){s.replay&&zt(!1),s.symbol=String(i.symbol).toUpperCase(),s.name=i.name||s.symbol,s.instrument={symbol:s.symbol,name:s.name,exchange:i.exchange||"",type:i.type||""},s.overview=null,s.spot=null,p("symbol-input").value=s.symbol,Le(),Te(),G(),De(),Ot()}function ee(i){s.tab=i;for(let t of document.querySelectorAll(".tab"))t.classList.toggle("active",t.dataset.tab===i);for(let t of document.querySelectorAll(".tab-pane"))t.classList.toggle("active",t.dataset.pane===i);i==="watchlist"&&(Bt(),Ee()),i==="summary"&&Ht(),i==="alerts"&&te(),i==="objects"&&ct(),G()}function ko(){if(!s.candles.length)return null;let i=Qt(s.candles),t=i.close,e=et(t),n=et(ze(t,14)),o=Fe(t,12,26,9),l=et(o.line),a=et(o.signal),r=Oe(i.high,i.low,t,14,3,3),c=et(r.k),d=et(Pt(t,20)),u=et(bt(t,20)),h=et(bt(t,50)),f=et(bt(t,200)),m=We(i.high,i.low,t,14),v=et(m.adx),g=et(m.plusDI),y=et(m.minusDI),b=et(ue(i.high,i.low,t,14)),x=[],M=(H,Q,lt)=>x.push({label:H,value:Q,signal:lt}),C=H=>H==null||e==null?"neutral":e>H?"buy":"sell";M("RSI (14)",n==null?"\u2014":n.toFixed(2),n==null?"neutral":n<30?"buy":n>70?"sell":"neutral"),M("Stochastic %K",c==null?"\u2014":c.toFixed(2),c==null?"neutral":c<20?"buy":c>80?"sell":"neutral"),M("MACD",l==null?"\u2014":l.toFixed(3),l==null||a==null?"neutral":l>a?"buy":"sell"),M("EMA (20)",d==null?"\u2014":U(d),C(d)),M("SMA (20)",u==null?"\u2014":U(u),C(u)),M("SMA (50)",h==null?"\u2014":U(h),C(h)),M("SMA (200)",f==null?"\u2014":U(f),C(f)),M("ADX (14)",v==null?"\u2014":v.toFixed(2),v==null||g==null||y==null?"neutral":v>=25?g>y?"buy":"sell":"neutral");let k=x.filter(H=>H.signal==="buy").length,L=x.filter(H=>H.signal==="sell").length,w=x.length-k-L,N=k-L,$="Neutral",z="neutral";N>=4?($="Strong buy",z="buy"):N>=2?($="Buy",z="buy"):N<=-4?($="Strong sell",z="sell"):N<=-2&&($="Sell",z="sell");let S=-1/0,T=1/0,A=0;for(let H=0;H<s.candles.length;H++)S=Math.max(S,s.candles[H][2]),T=Math.min(T,s.candles[H][3]),A+=s.candles[H][5]||0;let B=s.candles[0][4],O=B?(e-B)/B*100:0;return{rows:x,buys:k,sells:L,neutrals:w,score:N,label:$,bias:z,stats:{"Period change":`${O>=0?"+":""}${O.toFixed(2)}%`,"Period high":U(S),"Period low":U(T),"Average volume":ve(A/Math.max(1,s.candles.length)),"ATR (14)":b==null?"\u2014":`${U(b)} (${(b/e*100).toFixed(2)}%)`,Bars:String(s.candles.length),Timezone:s.dataMeta?.timezone||"\u2014",Interval:`${ut()} \xB7 ${Jt()}`}}}function Ht(){let i=ko();s.lastSummary=i;let t=p("summary-rows"),e=p("stats-grid"),n=document.querySelector(".gauge");if(!i){p("summary-score").textContent="\u2014",p("summary-signal").textContent="Waiting for data\u2026",p("summary-detail").textContent="Load a symbol to run the analysis.",n.className="gauge",t.innerHTML="",e.innerHTML="";return}p("summary-score").textContent=i.score>0?`+${i.score}`:String(i.score),p("summary-signal").textContent=i.label,p("summary-detail").textContent=`${i.buys} buy \xB7 ${i.sells} sell \xB7 ${i.neutrals} neutral`,n.className=`gauge ${i.bias}`,t.innerHTML=i.rows.map(o=>`<div class="summary-row">
        <span>${at(o.label)}</span>
        <span class="val">${at(o.value)}</span>
        <span class="signal-chip ${o.signal}">${o.signal}</span>
      </div>`).join(""),e.innerHTML=Object.entries(i.stats).map(([o,l])=>`<div class="stat"><dt>${at(o)}</dt><dd>${at(l)}</dd></div>`).join("")}function Vt(){let i=p("data-body"),t=p("data-count");if(!i||!t)return;if(!s.candles.length){i.innerHTML="",t.textContent="0",p("data-note").textContent="No bars loaded.";return}let e=Qe.has(s.interval),n=s.candles.slice(-Ni).reverse(),o=n.map(([l,a,r,c,d,u])=>{let h=E.formatCached(e?"full":"dayYear",l);return`<tr>
        <td>${at(h)}</td>
        <td>${U(a)}</td>
        <td>${U(r)}</td>
        <td>${U(c)}</td>
        <td class="${d>=a?"up-text":"down-text"}">${U(d)}</td>
        <td>${ve(u)}</td>
      </tr>`}).join("");i.innerHTML=o,t.textContent=String(s.candles.length),p("data-note").textContent=`Latest ${n.length} of ${s.candles.length} bars \xB7 ${s.dataMeta?.timezone||""}`}function Lo(){if(!s.candles.length)return;let i=["time_utc,open,high,low,close,volume"];for(let[t,e,n,o,l,a]of s.candles)i.push(`${new Date(t).toISOString()},${e},${n},${o},${l},${a}`);Ii(i.join(`
`),`${s.symbol}-${s.interval}.csv`,"text/csv;charset=utf-8")}var qt=null;function Bt(){let i=p("watchlist-list");if(i.innerHTML="",!s.watchlist.length){let t=document.createElement("li");t.className="empty",t.textContent="Add symbols to follow their quotes.",i.appendChild(t);return}for(let t of s.watchlist){let e=s.quotes.get(t),n=document.createElement("li");n.className="list-item watchlist-row",n.title=`Load ${t}`,n.draggable=!0,n.addEventListener("dragstart",h=>{qt=t,n.classList.add("dragging"),h.dataTransfer?.setData("text/plain",t),h.dataTransfer&&(h.dataTransfer.effectAllowed="move")}),n.addEventListener("dragend",()=>{qt=null,n.classList.remove("dragging");for(let h of i.querySelectorAll(".drop-before, .drop-after"))h.classList.remove("drop-before","drop-after")}),n.addEventListener("dragover",h=>{if(!qt||qt===t)return;h.preventDefault(),h.dataTransfer&&(h.dataTransfer.dropEffect="move");let f=n.getBoundingClientRect(),m=h.clientY>f.top+f.height/2;n.classList.toggle("drop-after",m),n.classList.toggle("drop-before",!m)}),n.addEventListener("dragleave",()=>n.classList.remove("drop-before","drop-after")),n.addEventListener("drop",h=>{h.preventDefault(),n.classList.remove("drop-before","drop-after");let f=qt;if(!f||f===t)return;let m=n.getBoundingClientRect(),v=h.clientY>m.top+m.height/2,g=s.watchlist.filter(b=>b!==f),y=g.indexOf(t);g.splice(v?y+1:y,0,f),s.watchlist=g,qe(),Bt()});let o=document.createElement("div");o.className="list-main";let l=document.createElement("div");l.className="watch-head";let a=document.createElement("span");a.className="watch-symbol",a.textContent=t,l.appendChild(a);let r=document.createElement("span");r.className="list-meta",r.textContent=t===s.symbol?"On chart":"",o.append(l,r);let c=document.createElement("span");c.className="watch-price",c.textContent=e?Ri(e.price):"\u2014";let d=document.createElement("span");d.className=`watch-change ${e?e.change>=0?"up":"down":""}`,d.textContent=e?`${e.change>=0?"+":""}${e.changePct.toFixed(2)}%`:"";let u=document.createElement("button");u.type="button",u.className="icon-btn tiny",u.title="Remove from watchlist",u.textContent="\xD7",u.addEventListener("click",h=>{h.stopPropagation(),s.watchlist=s.watchlist.filter(f=>f!==t),qe(),Bt()}),e||(o.title="Quote pending"),n.append(o,c,d,u),n.addEventListener("click",()=>{let h=s.meta?.popular.find(f=>f.symbol===t)||{symbol:t,name:t};Se(h)}),i.appendChild(n)}}async function Ee(){let i=s.watchlist.slice(0,15);if(i.length)try{let t=await St(`/api/quotes?symbols=${encodeURIComponent(i.join(","))}`);for(let e of t.results||[])s.quotes.set(e.symbol,e);Bt()}catch{}}function So(){let i=p("watchlist-input"),t=i.value.trim().toUpperCase();Zt.test(t)&&(s.watchlist.includes(t)||(s.watchlist.push(t),qe()),i.value="",Bt(),Ee())}function jn(){return{chartType:s.settings.chartType,logScale:s.settings.logScale,showGrid:s.settings.showGrid,background:s.settings.background,gridColor:s.settings.gridColor,upColor:s.settings.upColor,downColor:s.settings.downColor,upBorderColor:s.settings.upBorderColor,downBorderColor:s.settings.downBorderColor,upWickColor:s.settings.upWickColor,downWickColor:s.settings.downWickColor,borderVisible:s.settings.borderVisible,wickVisible:s.settings.wickVisible,lineColor:s.settings.lineColor}}function Un(){p("set-chart-type").value=s.settings.chartType,p("set-background").value=s.settings.background,p("set-grid-color").value=s.settings.gridColor,p("set-up-color").value=s.settings.upColor,p("set-down-color").value=s.settings.downColor,p("set-up-border-color").value=s.settings.upBorderColor,p("set-down-border-color").value=s.settings.downBorderColor,p("set-up-wick-color").value=s.settings.upWickColor,p("set-down-wick-color").value=s.settings.downWickColor,p("set-border-visible").checked=s.settings.borderVisible,p("set-wick-visible").checked=s.settings.wickVisible,p("set-line-color").value=s.settings.lineColor,p("set-grid").checked=s.settings.showGrid,p("set-log").checked=s.settings.logScale,p("set-live").checked=s.settings.live,p("set-chart-shift").value=String(s.settings.chartShift),p("live-toggle").classList.toggle("on",s.settings.live)}function _(i,t){s.settings[i]=t,E.setOptions(jn()),i==="chartShift"&&E.setChartShift(t),i==="live"&&De(),Un(),Ne(),G()}function Eo(i){if(!Array.isArray(i)||!i.length)return!1;let t=s.candles,e=!1;for(let n of i){if(!Array.isArray(n)||n.length<5)continue;let o=t.length-1;if(o>=0&&n[0]===t[o][0])t[o]=n,e=!0;else if(o<0||n[0]>t[o][0])t.push(n),e=!0;else for(let l=Math.max(0,o-24);l<=o;l++)if(t[l][0]===n[0]){t[l]=n,e=!0;break}}return e}function qn(){s.spotStream&&(s.spotStream.close(),s.spotStream=null)}function To(i){if(String(i.marketState||"").toLowerCase()==="closed"||i.stale)return"spot \xB7 market closed";let e=Number(i.ageMs);return!Number.isFinite(e)||e<1500?"spot \xB7 live":`spot \xB7 ${(e/1e3).toFixed(1)}s`}function Xn(i){pt(`${s.candles.length} bars \xB7 ${ut()} \xB7 ${Jt()} \xB7 ${To(i)}`);let t=p("status");t.title=[i.feed,i.source,i.bid?`bid ${i.bid}`:"",i.ask?`ask ${i.ask}`:""].filter(Boolean).join(" \xB7 ")}function Zn(i,t){let e=s.candles[s.candles.length-1];if(!e)return;let n=Number(t);Number.isFinite(n)&&n<e[0]||(e[4]=i,e[2]=Math.max(e[2],i),e[3]=Math.min(e[3],i))}function Ao(i){if(!i||s.replay||String(i.symbol).toUpperCase()!==s.symbol)return;let t=Number(i.price);if(!Number.isFinite(t))return;s.spot=i,s.livePrice=t,Zn(t,i.timestamp);let e=Number(i.previousClose);if(Number.isFinite(e)){let n=e!==s.livePrevClose;s.livePrevClose=e,n&&ft()}E.updateSpot(t,Number(i.timestamp)||null),Wt(),Xn(i),In()}function No(){if(qn(),!s.settings.live||s.replay||typeof EventSource>"u")return;let i=s.symbol,t=new EventSource(`/api/stream?symbol=${encodeURIComponent(i)}`);s.spotStream=t,t.onmessage=e=>{if(s.spotStream===t)try{Ao(JSON.parse(e.data))}catch{}},t.addEventListener("unsupported",()=>{t.close(),s.spotStream===t&&(s.spotStream=null)})}function Do(i){if(!i||String(i.symbol).toUpperCase()!==s.symbol)return;let t=i.liveInterval===s.interval?i.bars||[]:[],e=Eo(t),n=Number(i.price),o=s.spot&&i.spot&&Number(s.spot.timestamp)>Number(i.spot.timestamp);if(E.updateLive(t,Number.isFinite(n)&&!o?n:null),Number.isFinite(n)&&!o){s.livePrice=n,i.spot&&(s.spot=i.spot);let a=Number(i.previousClose)||null,r=a!==s.livePrevClose;s.livePrevClose=a,Wt(),r&&ft()}s.spot&&Number.isFinite(s.livePrice)&&(Zn(s.livePrice,s.spot.timestamp),E.updateSpot(s.livePrice,Number(s.spot.timestamp)||null));let l=s.candles.length?s.candles[s.candles.length-1][0]:null;if(e&&l!==s.liveBarTime&&(s.liveBarTime=l,nt(),Vt()),i.spot)Xn(i.spot);else{let a=Number(i.ageMs)||0;pt(`${s.candles.length} bars \xB7 ${ut()} \xB7 ${Jt()} \xB7 live ${a<1500?"now":`${(a/1e3).toFixed(1)}s`}`)}}async function Tn(){if(s.liveInFlight||s.replay||!s.settings.live)return;s.liveInFlight=!0;let i=s.symbol;try{let t=await St(`/api/live?symbol=${encodeURIComponent(i)}&interval=${encodeURIComponent(s.interval)}`);s.symbol===i&&Do(t),Date.now()-s.lastRefreshAt>6e4&&(s.lastRefreshAt=Date.now(),Ot({silent:!0,preserveView:!0}))}catch{}finally{s.liveInFlight=!1}}function De(){if(s.liveTimer&&(clearInterval(s.liveTimer),s.liveTimer=null),p("live-toggle").classList.toggle("on",s.settings.live),p("set-live").checked=s.settings.live,!s.settings.live){qn(),s.spot=null;return}No(),s.lastRefreshAt=Date.now();let i=Qe.has(s.interval)?250:1500;s.liveTimer=setInterval(()=>{document.hidden||s.replay||Tn()},i),Tn()}function Po(){for(let i of document.querySelectorAll("#draw-tools .tool[data-tool]"))i.addEventListener("click",()=>E.setTool(i.dataset.tool));p("clear-drawings").addEventListener("click",()=>E.clearDrawings()),p("settings-clear-drawings").addEventListener("click",()=>E.clearDrawings())}function Ro(i){for(let t of document.querySelectorAll("#draw-tools .tool[data-tool]"))t.classList.toggle("active",t.dataset.tool===i)}function ge(i){document.body.classList.add("panel-open"),i&&ee(i)}function ye(i){let t=Nn(i);return s.settings.panelWidth=t,document.documentElement.style.setProperty("--panel-width",`${t}px`),t}function Io(){window.matchMedia("(max-width: 720px)").matches&&document.body.classList.remove("panel-open"),p("toggle-panel").addEventListener("click",()=>{document.body.classList.toggle("panel-open")});let i=p("panel-resizer");if(i){let e=null;i.addEventListener("pointerdown",o=>{o.pointerType==="mouse"&&o.button!==0||(e={startX:o.clientX,startWidth:s.settings.panelWidth||360},i.classList.add("dragging"),i.setPointerCapture?.(o.pointerId),o.preventDefault())}),i.addEventListener("pointermove",o=>{e&&ye(e.startWidth-(o.clientX-e.startX))});let n=o=>{if(e){e=null,i.classList.remove("dragging");try{i.releasePointerCapture?.(o.pointerId)}catch{}G()}};i.addEventListener("pointerup",n),i.addEventListener("pointercancel",n),i.addEventListener("dblclick",()=>{ye(360),G()}),window.addEventListener("resize",()=>ye(s.settings.panelWidth))}p("close-panel").addEventListener("click",()=>{document.body.classList.remove("panel-open")}),p("open-search").addEventListener("click",ke),p("quick-search").addEventListener("click",ke),p("open-indicators").addEventListener("click",()=>ge("indicators")),p("open-settings").addEventListener("click",()=>ge("settings")),p("open-alert").addEventListener("click",kn),p("new-alert").addEventListener("click",kn),p("close-alert").addEventListener("click",xe),p("create-alert").addEventListener("click",qi),p("alert-modal").addEventListener("mousedown",e=>{e.target===p("alert-modal")&&xe()}),p("close-indicator-modal").addEventListener("click",Xt),p("indicator-modal-done").addEventListener("click",Xt),p("indicator-modal-remove").addEventListener("click",()=>{let e=Ft;Xt(),e&&nn(e)}),p("indicator-modal-visible").addEventListener("change",e=>{let n=s.active.find(o=>o.id===Ft);n&&(n.hidden=!e.target.checked,G(),nt())}),p("indicator-modal").addEventListener("mousedown",e=>{e.target===p("indicator-modal")&&Xt()}),p("close-drawing-modal").addEventListener("click",me),p("drawing-modal-done").addEventListener("click",me),p("drawing-modal-duplicate").addEventListener("click",()=>{if(!ht)return;let e=E.duplicateDrawing(ht);ct(),e&&Ce(e)}),p("drawing-modal-lock").addEventListener("change",e=>{ht&&(E.setDrawingLocked(ht,e.target.checked),ct())}),p("drawing-modal-remove").addEventListener("click",()=>{let e=ht;me(),e&&(E.removeDrawing(e),ct())}),p("drawing-modal").addEventListener("mousedown",e=>{e.target===p("drawing-modal")&&me()}),p("interval-btn").addEventListener("click",e=>{e.stopPropagation(),p("charttype-menu").hidden=!0,p("interval-menu").hidden=!p("interval-menu").hidden}),p("charttype-btn").addEventListener("click",e=>{e.stopPropagation(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!p("charttype-menu").hidden});for(let e of document.querySelectorAll("#charttype-menu [data-charttype]"))e.addEventListener("click",()=>{_("chartType",e.dataset.charttype),p("charttype-menu").hidden=!0,Ne()});document.addEventListener("click",e=>{e.target.closest(".tv-menu-wrap")||(p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0)}),p("undo-btn").addEventListener("click",zn),p("redo-btn").addEventListener("click",Xe),p("replay-btn").addEventListener("click",()=>{s.replay?zt(!0):Xi(),p("replay-btn").classList.toggle("active",!!s.replay)}),p("replay-play").addEventListener("click",Zi),p("replay-step").addEventListener("click",_i),p("replay-exit").addEventListener("click",()=>zt(!0)),p("fullscreen").addEventListener("click",async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}}),p("zoom-in").addEventListener("click",()=>E.zoomBy(.75)),p("zoom-out").addEventListener("click",()=>E.zoomBy(1.33)),p("scroll-left").addEventListener("click",()=>E.scrollBy(-1)),p("scroll-right").addEventListener("click",()=>E.scrollBy(1)),p("detail-technicals").addEventListener("click",e=>{e.target.closest("[data-tech-tab]")&&ge(e.target.closest("[data-tech-tab]").dataset.techTab)}),p("new-indicator").addEventListener("click",()=>{ge("indicators"),Vn(null)}),p("close-editor").addEventListener("click",Yn),p("run-indicator").addEventListener("click",()=>_e(!1)),p("save-indicator").addEventListener("click",()=>_e(!0)),p("refresh").addEventListener("click",()=>Ot()),p("live-toggle").addEventListener("click",()=>_("live",!s.settings.live));let t=p("export-csv");t&&t.addEventListener("click",Lo);for(let e of document.querySelectorAll(".tab"))e.addEventListener("click",()=>ee(e.dataset.tab));for(let e of document.querySelectorAll(".snippet"))e.addEventListener("click",()=>{let n=fo[e.dataset.snippet];n&&po(n)});p("snapshot").addEventListener("click",()=>{try{let e=E.snapshot(),n=document.createElement("a");n.href=e,n.download=`${s.symbol}-${s.interval}.png`,document.body.appendChild(n),n.click(),n.remove()}catch{Lt("Could not export the chart image.",!0)}}),p("watchlist-form").addEventListener("submit",e=>{e.preventDefault(),So()}),p("set-chart-type").addEventListener("change",e=>_("chartType",e.target.value)),p("set-background").addEventListener("input",e=>_("background",e.target.value)),p("set-grid-color").addEventListener("input",e=>_("gridColor",e.target.value)),p("set-up-color").addEventListener("input",e=>_("upColor",e.target.value)),p("set-down-color").addEventListener("input",e=>_("downColor",e.target.value)),p("set-up-border-color").addEventListener("input",e=>_("upBorderColor",e.target.value)),p("set-down-border-color").addEventListener("input",e=>_("downBorderColor",e.target.value)),p("set-up-wick-color").addEventListener("input",e=>_("upWickColor",e.target.value)),p("set-down-wick-color").addEventListener("input",e=>_("downWickColor",e.target.value)),p("set-border-visible").addEventListener("change",e=>_("borderVisible",e.target.checked)),p("set-wick-visible").addEventListener("change",e=>_("wickVisible",e.target.checked)),p("set-line-color").addEventListener("input",e=>_("lineColor",e.target.value)),p("set-grid").addEventListener("change",e=>_("showGrid",e.target.checked)),p("set-log").addEventListener("change",e=>_("logScale",e.target.checked)),p("set-live").addEventListener("change",e=>_("live",e.target.checked)),p("set-chart-shift").addEventListener("change",e=>_("chartShift",Dn(e.target.value))),p("reset-view").addEventListener("click",()=>E.resetView()),p("settings-reset-scale").addEventListener("click",()=>E.resetPriceScale())}function zo(){let i=p("indicator-code");i.addEventListener("input",Kt),i.addEventListener("scroll",Hn),i.addEventListener("keydown",t=>{if(t.key==="Tab"){t.preventDefault();let e=i.selectionStart,n=i.selectionEnd;i.value=`${i.value.slice(0,e)}  ${i.value.slice(n)}`,i.selectionStart=i.selectionEnd=e+2,Kt()}(t.metaKey||t.ctrlKey)&&t.key==="Enter"&&(t.preventDefault(),_e(!1))})}function Fo(){document.addEventListener("keydown",i=>{let t=document.activeElement?.tagName,e=t==="INPUT"||t==="TEXTAREA"||t==="SELECT",n=i.metaKey||i.ctrlKey;if(n&&i.key.toLowerCase()==="k"){i.preventDefault(),ke();return}i.key==="/"&&!e&&(i.preventDefault(),ke()),n&&i.key.toLowerCase()==="z"&&!e&&(i.preventDefault(),i.shiftKey?Xe():zn()),n&&i.key.toLowerCase()==="y"&&!e&&(i.preventDefault(),Xe()),i.key==="Escape"&&(E.cancelAction(),Le(),xe(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0),(i.key==="Delete"||i.key==="Backspace")&&!e&&E.selectedId&&(i.preventDefault(),E.deleteSelected())})}function $o(){E.onRenderStats=t=>{s.renderStats=t,Pn()},E.onDrawingsChange=t=>{let e=wt(),n=s.drawings[e]||[];!s.applyingHistory&&JSON.stringify(n)!==JSON.stringify(t)&&(s.undoStack.push({key:e,list:n}),s.undoStack.length>40&&s.undoStack.shift(),s.redoStack=[]),s.drawings[e]=t,tn(),ct(),Ae()},E.onToolChange=t=>Ro(t),E.onViewChange=()=>Oi(),E.onLegendClick=t=>Ze(t),E.onDrawingClick=t=>Ce(t);let i=()=>{E.count&&(s.views[wt()]=E.getViewState()),Et()};window.addEventListener("beforeunload",i),document.addEventListener("visibilitychange",()=>{document.hidden&&i()})}async function Bo(){globalThis.__pyview={chart:E,state:s,listBuiltins:()=>vt.map(i=>({id:i.id,name:i.name,pane:i.pane})),visible:()=>E.visible(),legendHits:()=>E.legendHits.map(i=>({...i})),runBuiltin:i=>{let t=vt.find(e=>e.id===i);return t?jt(t,Qt(s.candles),{},{meta:s.dataMeta,precision:E.precision}):{ok:!1,error:"unknown indicator: "+i}}},fn(),$o(),yo(),Io(),zo(),Fo(),Po(),Oo();try{s.meta=await St("/api/meta")}catch(i){Lt(`Cannot reach the server: ${i.message}`,!0),pt("Offline");return}if(await Wi(),ye(s.settings.panelWidth),!s.active.length)for(let i of[kt,"builtin:sessions","builtin:liquidity"]){let t=vt.find(e=>e.id===i);t&&s.active.push({id:t.id,sourceId:t.id,name:t.name,pane:t.pane,code:t.code,allowEmpty:t.allowEmpty,inputs:{},hidden:!1})}E.setOptions(jn()),E.setChartShift(s.settings.chartShift),p("symbol-input").value=s.symbol,Te(),Fn(),en(),$t(),Gt(),ct(),Bt(),te(),Ht(),Vt(),ft(),Un(),Ne(),Ae(),De(),Cn(),s.clockTimer=setInterval(Cn,1e3),ee(s.tab),s.quoteTimer=setInterval(()=>{document.hidden||Ee()},5e3),await Ot(),Ee()}function Oo(){p("indicator-code").value=He,Kt(),p("indicator-name").value="My indicator"}Bo();
//# sourceMappingURL=app.js.map
