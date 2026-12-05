var pi=Object.defineProperty;var fi=(i,t)=>{for(var e in t)pi(i,e,{get:t[e],enumerable:!0})};var he={background:"#131722",grid:"#1e2430",border:"#2a2e39",text:"#9aa4b8",textStrong:"#dfe4ee",textMuted:"#787b86",crosshair:"#7c8798",badge:"#3a3f4b",volumeUp:"rgba(38, 166, 154, 0.45)",volumeDown:"rgba(239, 83, 80, 0.45)",drawing:"#f0b90b"},dt=12,mi=4,gi=[0,.236,.382,.5,.618,.786,1],bi=new Set(["trendline","hline","rect","fib","measure","longpos","shortpos","frvp","eraser"]),fn={accountSize:1e4,riskPercent:1,lotSize:1,leverage:1,qtyPrecision:2},gt=24,yi=new Set(["longpos","shortpos"]),Ue={color:"#f0b90b",lineWidth:1.4,lineStyle:"solid"},mn={solid:[],dashed:[6,4],dotted:[2,3]};function vi(i){let t=i&&i.settings||{},e=mn[t.lineStyle]?t.lineStyle:Ue.lineStyle,n=typeof t.color=="string"&&/^#[0-9a-f]{6}$/i.test(t.color)?t.color:Ue.color,o=Math.min(Math.max(Number(t.lineWidth)||Ue.lineWidth,.5),8);return{color:n,width:o,lineStyle:e,dash:mn[e]}}var I=(i,t,e)=>Math.min(Math.max(i,t),e),pe=new Map;function ht(i,t){let e=`${i}|${t}`,n=pe.get(e);if(n!==void 0)return n;let o=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(i||"");if(!o)return i;let r=`rgba(${parseInt(o[1],16)}, ${parseInt(o[2],16)}, ${parseInt(o[3],16)}, ${t})`;return pe.size>256&&pe.clear(),pe.set(e,r),r}var fe=new Map;function gn(i){let t=String(i||""),e=fe.get(t);if(e)return e;let n=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(t),o=.09;n&&(o=(.2126*parseInt(n[1],16)+.7152*parseInt(n[2],16)+.0722*parseInt(n[3],16))/255);let r=o>.55?{base:"#5d606b",strong:"#131722",muted:"#787b86"}:{base:"#9aa4b8",strong:"#dfe4ee",muted:"#787b86"};return fe.size>32&&fe.clear(),fe.set(t,r),r}var bn=new Map;function $t(i){let t=bn.get(i);return t||(t=new Intl.NumberFormat("en-US",{minimumFractionDigits:i,maximumFractionDigits:i}),bn.set(i,t)),t}function yn(i,t){if(!Number.isFinite(i)||i<=0)return 1;let e=i/Math.max(1,t),n=Math.pow(10,Math.floor(Math.log10(e))),o=e/n,r=10;return o<=1?r=1:o<=2?r=2:o<=2.5?r=2.5:o<=5&&(r=5),r*n}var wi=i=>!Number.isFinite(i)||i<=0?2:I(Math.ceil(-Math.log10(i)),0,8);function vn(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function xi(i,t,e,n,o,r){let a=o-e,l=r-n,c=a*a+l*l;if(c===0)return Math.hypot(i-e,t-n);let u=((i-e)*a+(t-n)*l)/c;return u=I(u,0,1),Math.hypot(i-(e+u*a),t-(n+u*l))}var me=class{constructor(t,e){if(this.canvas=t,this.ctx=t.getContext("2d"),this.overlay=e,this.octx=e.getContext("2d"),this.options={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#26a69a",downColor:"#ef5350",upBorderColor:"#26a69a",downBorderColor:"#ef5350",upWickColor:"#26a69a",downWickColor:"#ef5350",borderVisible:!0,wickVisible:!0,lineColor:"#4c9aff"},this.ui=gn(this.options.background),this.volumeVisible=!0,this.meta={},this.indicators=[],this.drawings=[],this.tool="cursor",this.selectedId=null,this.pendingDrawing=null,this.dragging=null,this.panning=null,this.manualScale=null,this.axisDrag=null,this.timeDrag=null,this.lastPrice=null,this.mouse={x:null,y:null,inside:!1},this.pointers=new Map,this.pinch=null,this.momentum=null,this.legendHits=[],this.onLegendClick=null,this.profileCache=new WeakMap,this.outcomeCache=new WeakMap,this.width=10,this.height=10,this.count=0,this.view={offset:0,count:120},this.chartShift=10,this.precision=5,this.geom=null,this.needsBase=!0,this.needsOverlay=!0,this.frame=null,this.labelCache=new Map,this.heikin=null,this.barStepCache=null,this.onRenderStats=null,this.onDrawingsChange=null,this.onViewChange=null,this.onToolChange=null,this.onDrawingClick=null,this.raf=typeof requestAnimationFrame=="function"?o=>requestAnimationFrame(o):o=>setTimeout(o,16),this.bindEvents(),typeof ResizeObserver<"u"){this.resizeObserver=new ResizeObserver(()=>this.resize());for(let o of[t.parentElement,document.documentElement])o&&this.resizeObserver.observe(o)}let n=globalThis.window;n?.addEventListener?.("resize",()=>this.resize()),n?.addEventListener?.("orientationchange",()=>this.resize()),document.addEventListener("fullscreenchange",()=>this.resize()),n?.visualViewport?.addEventListener?.("resize",()=>this.resize()),this.resize()}setData(t,e={},{preserveView:n=!1}={}){let o=t.length;this.times=new Float64Array(o),this.open=new Float64Array(o),this.high=new Float64Array(o),this.low=new Float64Array(o),this.close=new Float64Array(o),this.volume=new Float64Array(o);for(let a=0;a<o;a++){let l=t[a];this.times[a]=l[0],this.open[a]=l[1],this.high[a]=l[2],this.low[a]=l[3],this.close[a]=l[4],this.volume[a]=l[5]||0}let r=this.count;if(this.count=o,this.meta=e||{},this.formatters=this.buildFormatters(this.meta.timezone||"UTC"),this.precision=this.pickPrecision(o?this.close[o-1]:1,this.meta),this.labelCache.clear(),this.heikin=null,this.lastPrice=null,this.barStepCache=null,n&&r>0){let a=o-r;this.view={offset:this.view.offset+Math.max(0,a),count:this.view.count}}else this.autoView(),this.manualScale=null;this.syncDrawingAnchors(),this.invalidate()}setIndicators(t){this.indicators=(t||[]).filter(e=>e&&e.ok),this.invalidate()}updateSpot(t,e=null){if(!this.count||!Number.isFinite(t))return!1;let n=this.count-1;return e!==null&&this.times[n]>e?!1:(this.close[n]=t,this.open[n]=Number.isFinite(this.open[n])?this.open[n]:t,this.high[n]=Math.max(this.high[n],t),this.low[n]=Math.min(this.low[n],t),this.lastPrice=t,this.precision=this.pickPrecision(t,this.meta),this.invalidate(),!0)}updateLive(t,e=null){if(!this.count)return!1;let n=!1,o=0,r=this.count,a=r-1,l=(u,d)=>{this.times[u]=d[0],this.open[u]=d[1],this.high[u]=d[2],this.low[u]=d[3],this.close[u]=d[4],this.volume[u]=d[5]||0,n=!0},c=u=>{let d=(h,m)=>{let f=new Float64Array(this.count+1);return f.set(h),f[this.count]=m,f};this.times=d(this.times,u[0]),this.open=d(this.open,u[1]),this.high=d(this.high,u[2]),this.low=d(this.low,u[3]),this.close=d(this.close,u[4]),this.volume=d(this.volume,u[5]||0),this.count+=1,o+=1,n=!0};for(let u of t||[])if(!(!Array.isArray(u)||u.length<5)){if(this.count&&u[0]===this.times[this.count-1])l(this.count-1,u);else if(this.count&&u[0]>this.times[this.count-1])c(u);else for(let d=Math.max(0,this.count-24);d<this.count;d++)if(this.times[d]===u[0]){l(d,u);break}}if(Number.isFinite(e)&&(this.lastPrice=e),!n&&!Number.isFinite(e))return!1;if(o){let u=this.view.offset+this.view.count-r;u>=-.5&&(this.view.offset=this.clampOffset(this.count-this.view.count+Math.max(0,u))),this.heikin=null}return this.precision=this.pickPrecision(this.close[this.count-1],this.meta),this.invalidate(),!0}setOptions(t){this.options={...this.options,...t},this.ui=gn(this.options.background),this.invalidate()}setVolumeVisible(t){let e=!!t;e!==this.volumeVisible&&(this.volumeVisible=e,this.invalidate())}setDrawings(t){this.drawings=Array.isArray(t)?t.filter(Boolean):[],this.syncDrawingAnchors(),this.selectedId&&!this.drawings.some(e=>e.id===this.selectedId)&&(this.selectedId=null),this.invalidate()}getDrawings(){return this.drawings}setTool(t){this.tool=t||"cursor",this.pendingDrawing=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy",this.onToolChange?.(this.tool),this.invalidateOverlay()}cancelAction(){this.pendingDrawing=null,this.selectedId=null,this.setTool("cursor"),this.invalidate()}deleteSelected(){!this.selectedId||this.getDrawing(this.selectedId)?.locked||(this.drawings=this.drawings.filter(e=>e.id!==this.selectedId),this.selectedId=null,this.emitDrawings(),this.invalidate())}removeDrawing(t){let e=this.drawings.length;this.drawings=this.drawings.filter(n=>n.id!==t),this.drawings.length!==e&&(this.selectedId===t&&(this.selectedId=null),this.emitDrawings(),this.invalidate())}selectDrawing(t){let e=this.getDrawing(t);return this.selectedId=e?e.id:null,this.invalidate(),!!e}duplicateDrawing(t){let e=this.getDrawing(t);if(!e)return null;let n=JSON.parse(JSON.stringify(e));return n.id=`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,n.locked=!1,n.p1={...n.p1,index:n.p1.index+4},n.p2&&(n.p2={...n.p2,index:n.p2.index+4}),this.drawings.push(n),this.selectedId=n.id,this.emitDrawings(),this.invalidate(),n.id}setDrawingLocked(t,e){let n=this.getDrawing(t);n&&(n.locked=!!e,this.emitDrawings(),this.invalidate())}getViewState(){return{offset:this.view.offset,count:this.view.count,manualScale:this.manualScale?{...this.manualScale}:null}}setViewState(t){if(!t||!this.count)return!1;let e=I(Number(t.count)||this.view.count,dt,Math.max(dt,this.count));this.view={offset:this.clampOffset(Number(t.offset)||0,e),count:e};let n=t.manualScale;return this.manualScale=n&&Number.isFinite(n.min)&&Number.isFinite(n.max)&&n.max>n.min?{min:n.min,max:n.max}:null,this.invalidate(),!0}clearDrawings(){this.drawings=[],this.selectedId=null,this.pendingDrawing=null,this.emitDrawings(),this.invalidate()}emitDrawings(){this.onDrawingsChange?.(this.drawings)}autoView(){if(!this.count){this.view={offset:0,count:120};return}let t=Math.min(this.count,190),e=this.count-t;this.view={offset:e>0?this.clampOffset(e+this.chartShift,t):0,count:t}}setChartShift(t){let e=I(Math.round(Number(t)||0),0,60);if(e===this.chartShift)return;let n=this.count,o=n?Math.abs(this.view.offset+this.view.count-n-this.chartShift)<1.5:!0;if(this.chartShift=e,n){let r=o?this.view.count>=n?0:Math.max(0,n-this.view.count+e):this.view.offset;this.view={offset:this.clampOffset(r,this.view.count),count:this.view.count}}this.invalidate()}minOffset(t=this.count,e=this.view.count){return t?-Math.max(0,Math.min(e,t)-dt):0}maxOffset(t=this.count,e=this.view.count){return t?Math.max(0,t-Math.min(Math.max(dt,1),e)):0}clampOffset(t,e=this.view.count){return I(t,this.minOffset(this.count,e),this.maxOffset(this.count,e))}resetView(){this.autoView(),this.manualScale=null,this.invalidate()}resetPriceScale(){this.manualScale=null,this.invalidate()}pickPrecision(t,e={}){return 5}buildFormatters(t){let e=n=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:t,...n})}catch{return new Intl.DateTimeFormat("en-US",n)}};return{time:e({hour:"2-digit",minute:"2-digit",hour12:!1}),day:e({month:"short",day:"numeric"}),dayYear:e({month:"short",day:"numeric",year:"numeric"}),month:e({month:"short",year:"2-digit"}),full:e({month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:!1}),dayKey:e({year:"numeric",month:"2-digit",day:"2-digit"})}}formatCached(t,e){let n=`${t}|${e}`,o=this.labelCache.get(n);if(o)return o;let r=this.formatters?.[t]||this.formatters?.time,a=r?r.format(e):"";return this.labelCache.size>6e3&&this.labelCache.clear(),this.labelCache.set(n,a),a}isIntraday(){return["1m","5m","15m","30m","1h"].includes(this.meta.interval)}priceLabel(t,e=this.precision){return Number.isFinite(t)?$t(e).format(t):"\u2014"}resize(){let t=this.canvas.parentElement;if(!t)return;let e=t.getBoundingClientRect(),n=Math.max(120,Math.floor(e.width)),o=Math.max(120,Math.floor(e.height)),r=window.devicePixelRatio||1;if(!(n===this.width&&o===this.height&&r===this.dpr)){this.width=n,this.height=o,this.dpr=r;for(let a of[this.canvas,this.overlay])a.width=Math.floor(this.width*r),a.height=Math.floor(this.height*r),a.style.width=`${this.width}px`,a.style.height=`${this.height}px`,a.getContext("2d").setTransform(r,0,0,r,0,0);this.invalidate()}}layout(){let e=Number.isFinite(this.precision)?this.precision:5,n=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:0,o=$t(e).format(Number.isFinite(n)?n:0),r=I(Math.ceil(o.length*6.6)+16,72,150),a=8,l=24,c=38,u=Math.max(c+20,this.width-r),d=u-c,h=Math.max(20,this.height-a-l),m=this.indicators.filter(k=>k.pane==="separate").slice(0,mi),f=6,v=m.length?I(h*.18,50,110):0,b=Math.max(70,h-m.length*(v+f)),y=this.volumeVisible?Math.min(b*.17,84):0,g=b-y-(y?6:0),w={x:c,y:a,w:d,h:g},x={x:c,y:a+g+(y?6:0),w:d,h:y},S=[],M=a+b+f;for(let k=0;k<m.length;k++)S.push({x:c,y:M,w:d,h:v}),M+=v+f;return{padLeft:38,padRight:r,padTop:a,padBottom:l,plotLeft:c,plotRight:u,usableWidth:d,plotHeight:h,candleRect:w,volumeRect:x,separateRect:S,separate:m,priceHeight:b}}visible(){let t=this.count,e=I(this.view.count,Math.min(dt,t),Math.max(dt,t)),n=this.clampOffset(this.view.offset,e);return this.view={offset:n,count:e},{offset:n,count:e,start:Math.max(0,Math.floor(n)),end:Math.min(t,Math.ceil(n+e))}}priceExtent(t,e){let n=1/0,o=-1/0;for(let a=t;a<e;a++)this.low[a]<n&&(n=this.low[a]),this.high[a]>o&&(o=this.high[a]);for(let a of this.indicators)if(a.pane!=="separate"){for(let l of a.plots)if(l.type!=="histogram")for(let c=t;c<e;c++){let u=l.values[c];u!=null&&(u<n&&(n=u),u>o&&(o=u))}}if(Number.isFinite(this.lastPrice)&&(n=Math.min(n,this.lastPrice),o=Math.max(o,this.lastPrice)),!Number.isFinite(n)||!Number.isFinite(o))return{min:0,max:1};n===o&&(n-=1,o+=1);let r=(o-n)*.07;return{min:n-r,max:o+r}}paneExtent(t){let e=1/0,n=-1/0;for(let r of t.plots)if(r.type!=="histogram")for(let a=0;a<r.values.length;a++){let l=r.values[a];l!=null&&(l<e&&(e=l),l>n&&(n=l))}t.plots.some(r=>r.type==="histogram")&&(e=Math.min(e,0),n=Math.max(n,0));for(let r of t.levels||[])e=Math.min(e,r.value),n=Math.max(n,r.value);if(!Number.isFinite(e)||!Number.isFinite(n))return{min:0,max:1};e===n&&(e-=1,n+=1);let o=(n-e)*.1;return{min:e-o,max:n+o}}axisScale(t,e,n){if(this.options.logScale&&t.min>0){let r=Math.log(t.min),a=Math.log(t.max);return{toY:l=>e+(a-Math.log(Math.max(l,t.min*1e-6)))/(a-r)*n,toPrice:l=>Math.exp(a-(l-e)/n*(a-r))}}return{toY:r=>e+(t.max-r)/(t.max-t.min)*n,toPrice:r=>t.max-(r-e)/n*(t.max-t.min)}}heikinArrays(){if(this.heikin)return this.heikin;let t=this.count,e=new Float64Array(t),n=new Float64Array(t),o=new Float64Array(t),r=new Float64Array(t);for(let a=0;a<t;a++){let l=(this.open[a]+this.high[a]+this.low[a]+this.close[a])/4,c=a===0?(this.open[a]+this.close[a])/2:(e[a-1]+r[a-1])/2;e[a]=c,r[a]=l,n[a]=Math.max(this.high[a],c,l),o[a]=Math.min(this.low[a],c,l)}return this.heikin={open:e,high:n,low:o,close:r},this.heikin}invalidate(){this.needsBase=!0,this.needsOverlay=!0,this.onViewChange?.(),this.schedule()}invalidateOverlay(){this.needsOverlay=!0,this.schedule()}schedule(){this.frame||(this.frame=this.raf(()=>{this.frame=null,this.flush()}))}flush(){this.needsBase&&(this.needsBase=!1,this.drawBase(),this.needsOverlay=!0),this.needsOverlay&&(this.needsOverlay=!1,this.drawOverlay())}drawBase(){let t=performance.now(),e=this.ctx;if(e.clearRect(0,0,this.width,this.height),e.fillStyle=this.options.background,e.fillRect(0,0,this.width,this.height),!this.count){e.fillStyle=this.ui.base,e.font="13px ui-sans-serif, system-ui, -apple-system, sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText("No data",this.width/2,this.height/2),this.geom=null,this.onRenderStats?.({ms:performance.now()-t,bars:0,indicators:this.indicators.length});return}let n=this.layout(),{start:o,end:r,offset:a,count:l}=this.visible();if(r<=o)return;let c=this.manualScale?{min:this.manualScale.min,max:this.manualScale.max}:this.priceExtent(o,r),u=this.axisScale(c,n.candleRect.y,n.candleRect.h),d=f=>n.plotLeft+n.usableWidth*((f-a+.5)/l),h=n.usableWidth/l,m=0;for(let f=o;f<r;f++)m=Math.max(m,this.volume[f]);m||(m=1),this.geom={layout:n,xOf:d,toY:u.toY,toPrice:u.toPrice,extent:c,start:o,end:r,offset:a,count:l,barWidth:h,volumeMax:m,paneExtents:n.separate.map(f=>this.paneExtent(f))},this.options.showGrid&&this.drawGrid(e,this.geom),this.drawIndicatorShapes(e,this.geom,"back"),this.volumeVisible&&this.drawVolume(e,this.geom),this.drawPriceSeries(e,this.geom),this.drawOverlays(e,this.geom),this.drawMarkers(e,this.geom),this.drawIndicatorShapes(e,this.geom,"front"),this.drawSeparatePanes(e,this.geom),this.drawAxes(e,this.geom),this.drawLastPrice(e,this.geom),this.drawDrawings(e,this.geom),this.onRenderStats?.({ms:performance.now()-t,bars:r-o,indicators:this.indicators.length})}drawGrid(t,e){let{layout:n,extent:o,toY:r,start:a,end:l}=e,c=yn(o.max-o.min,I(n.candleRect.h/26,6,40)),u=this.precision;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.lineWidth=1,t.strokeStyle=this.options.gridColor;let d=$t(u),h=Math.ceil(o.min/c)*c,m=this.lastPaneBottom(n);t.beginPath();for(let y=h;y<=o.max;y+=c){let g=Math.round(r(y))+.5;g<n.candleRect.y-1||g>n.candleRect.y+n.candleRect.h+1||(t.moveTo(n.plotLeft,g),t.lineTo(n.plotRight,g))}t.stroke(),t.beginPath();for(let y of this.timeTicks(e)){let g=Math.round(e.xOf(y))+.5;t.moveTo(g,n.padTop),t.lineTo(g,m)}t.stroke();let f=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:null,v=Number.isFinite(f)?r(f):null,b=this.positionTagYs(e);t.fillStyle=this.ui.base;for(let y=h;y<=o.max;y+=c){let g=Math.round(r(y))+.5;g<n.candleRect.y-1||g>n.candleRect.y+n.candleRect.h+1||v!=null&&Math.abs(g-v)<13||b.some(w=>Math.abs(w-g)<11)||t.fillText(d.format(y),this.width-8,g)}}lastPaneBottom(t){if(!t.separateRect.length)return t.candleRect.y+t.candleRect.h;let e=t.separateRect[t.separateRect.length-1];return e.y+e.h}timeTicks(t){let e=Math.max(1,Math.ceil(84/Math.max(t.barWidth,1))),n=[];for(let o=t.start;o<t.end;o+=e)n.push(o);return n}drawVolume(t,e){let n=e.layout.volumeRect;if(!n.h)return;let o=Math.max(1,e.barWidth*.64),r=[[],[]],a=n.h-2;for(let c=e.start;c<e.end;c++){let u=this.volume[c]/e.volumeMax*a;r[this.close[c]>=this.open[c]?0:1].push(e.xOf(c)-o/2,n.y+n.h-u,Math.max(1,u))}let l=[ht(this.options.upColor,.45),ht(this.options.downColor,.45)];for(let c=0;c<2;c++){let u=r[c];if(u.length){t.fillStyle=l[c],t.beginPath();for(let d=0;d<u.length;d+=3)t.rect(u[d],u[d+1],o,u[d+2]);t.fill()}}t.fillStyle=this.options.gridColor,t.fillRect(n.x,n.y-4,n.w,1),t.fillStyle=this.ui.base,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="top",t.fillText(`VOL ${vn(e.volumeMax)}`,n.x+6,n.y+2)}drawPriceSeries(t,e){let{layout:n,start:o,end:r}=e,a=this.options.chartType,l=n.candleRect;if(t.save(),t.beginPath(),t.rect(l.x,l.y,l.w,l.h),t.clip(),a==="line"||a==="area"){this.drawCloseLine(t,e,a==="area"),t.restore();return}let c=a==="heikin"?this.heikinArrays():{open:this.open,high:this.high,low:this.low,close:this.close},u=this.options.upColor,d=this.options.downColor,h=this.options.upBorderColor||u,m=this.options.downBorderColor||d,f=this.options.upWickColor||h,v=this.options.downWickColor||m,b=this.options.borderVisible!==!1,y=this.options.wickVisible!==!1;if(a==="bars"){let M=Math.max(2,Math.min(5,e.barWidth*.35));t.lineWidth=1;for(let k=o;k<r;k++){let C=c.close[k]>=c.open[k];t.strokeStyle=b?C?h:m:y?C?f:v:C?u:d;let T=Math.round(e.xOf(k))+.5,P=e.toY(c.high[k]),N=e.toY(c.low[k]),L=e.toY(c.open[k]),D=e.toY(c.close[k]);t.beginPath(),y&&(t.moveTo(T,P),t.lineTo(T,N)),t.moveTo(T-M,L),t.lineTo(T,L),t.moveTo(T,D),t.lineTo(T+M,D),t.stroke()}t.restore();return}let g=Math.max(1,Math.round((e.barWidth*.7-1)/2)*2+1),w=e.barWidth<1.5,x={up:[],down:[]},S={up:[],down:[]};for(let M=o;M<r;M++){let C=c.close[M]>=c.open[M]?"up":"down",T=Math.round(e.xOf(M)),P=e.toY(c.high[M]),N=e.toY(c.low[M]);if(w){x[C].push(T+.5,P,N);continue}let L=e.toY(c.open[M]),D=e.toY(c.close[M]),A=T-Math.floor((g-1)/2),B=Math.round(Math.min(L,D)),H=Math.max(1,Math.round(Math.abs(D-L)));S[C].push(A,B,g,H),y&&x[C].push(A+Math.floor((g-1)/2)+.5,P,N)}if(y||w)for(let M of["up","down"]){let k=x[M];if(k.length){t.strokeStyle=w?M==="up"?u:d:M==="up"?f:v,t.lineWidth=1,t.beginPath();for(let C=0;C<k.length;C+=3)t.moveTo(k[C],k[C+1]),t.lineTo(k[C],k[C+2]);t.stroke()}}for(let M of["up","down"]){let k=S[M];if(k.length){t.fillStyle=a==="hollow"?this.options.background:M==="up"?u:d,t.beginPath();for(let C=0;C<k.length;C+=4)t.rect(k[C],k[C+1],k[C+2],k[C+3]);t.fill()}}if(b)for(let M of["up","down"]){let k=S[M];if(!k.length)continue;t.strokeStyle=M==="up"?h:m,t.lineWidth=1,t.beginPath();let C=!1;for(let T=0;T<k.length;T+=4){let P=k[T+2],N=k[T+3];P<3||N<2||(t.rect(k[T]+.5,k[T+1]+.5,P-1,N-1),C=!0)}C&&t.stroke()}t.restore()}drawCloseLine(t,e,n){let{layout:o,start:r,end:a}=e,l=o.candleRect.y+o.candleRect.h;t.beginPath();let c=!1;for(let u=r;u<a;u++){let d=e.xOf(u),h=e.toY(this.close[u]);c?t.lineTo(d,h):(t.moveTo(d,h),c=!0)}t.lineWidth=1.6,t.strokeStyle=this.options.lineColor,t.stroke(),n&&(t.lineTo(e.xOf(a-1),l),t.lineTo(e.xOf(r),l),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=this.options.lineColor,t.fill(),t.restore())}drawIndicatorShapes(t,e,n="back"){let o=e.layout.candleRect,r=this.indicators.filter(a=>a.pane!=="separate");if(t.save(),t.beginPath(),t.rect(o.x,o.y,o.w,o.h),t.clip(),n==="back")for(let a of r){for(let l of a.boxes||[]){let c=e.xOf(l.x1),u=e.xOf(l.x2);if(u<o.x||c>o.x+o.w)continue;let d=e.toY(l.top),h=e.toY(l.bottom);if(h<o.y||d>o.y+o.h)continue;let m=Math.max(o.x,c-e.barWidth/2),f=Math.min(o.x+o.w,u+e.barWidth/2)-m,v=Math.max(o.y,Math.min(d,h)),b=Math.min(o.y+o.h,Math.max(d,h))-v;f<=0||b<=0||(t.fillStyle=ht(l.color||"#2962ff",l.opacity??.15),t.fillRect(m,v,f,b),l.border&&(t.strokeStyle=ht(l.border,l.borderOpacity??.8),t.lineWidth=l.borderWidth||1,t.strokeRect(m+.5,v+.5,f-1,b-1)))}for(let l of a.lines||[]){let c=e.xOf(l.x1),u=e.toY(l.y1),d=e.xOf(l.x2),h=e.toY(l.y2);Math.max(c,d)<o.x||Math.min(c,d)>o.x+o.w||(t.strokeStyle=l.color||"#787b86",t.lineWidth=l.width||1,t.setLineDash(l.dash||[]),t.beginPath(),t.moveTo(c,u),t.lineTo(d,h),t.stroke(),t.setLineDash([]))}}else for(let a of r)for(let l of a.labels||[]){let c=e.xOf(l.x),u=e.toY(l.y);if(c<o.x-80||c>o.x+o.w+80||u<o.y||u>o.y+o.h)continue;let d=l.size||10;t.font=`${d}px ui-sans-serif, system-ui, -apple-system, sans-serif`,t.textAlign=l.align==="left"?"left":l.align==="center"?"center":"right",t.textBaseline="middle";let h=String(l.text??"").split(`
`),m=d+3,f=m*h.length,v=u-f/2;if(l.background){let b=0;for(let g of h)b=Math.max(b,t.measureText(g).width);let y=t.textAlign==="left"?c-3:t.textAlign==="center"?c-b/2-4:c-b-4;t.fillStyle=l.background,t.fillRect(y,v-2,b+8,f+4)}t.fillStyle=l.color||"#dfe4ee";for(let b of h)t.fillText(b,c,v+m/2),v+=m}t.restore()}drawOverlays(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip();for(let o of this.indicators)if(o.pane!=="separate"){for(let r of o.levels||[]){let a=Math.round(e.toY(r.value))+.5;a<n.y||a>n.y+n.h||(t.strokeStyle=r.color,t.setLineDash(r.dash||[]),t.beginPath(),t.moveTo(n.x,a),t.lineTo(e.layout.plotRight,a),t.stroke())}t.setLineDash([]);for(let r of o.plots)this.drawSeries(t,r,n,e.toY,e,e.toY(0))}t.restore()}drawSeries(t,e,n,o,r,a){let l=Math.max(0,r.start),c=Math.min(e.values.length,r.end);if(e.type==="histogram"){let d=Math.max(1,r.barWidth*.62);for(let h=l;h<c;h++){let m=e.values[h];if(m==null)continue;let f=o(m);t.fillStyle=m>=0?e.colorUp:e.colorDown,t.fillRect(r.xOf(h)-d/2,Math.min(f,a),d,Math.max(1,Math.abs(a-f)))}return}t.beginPath();let u=!1;for(let d=l;d<c;d++){let h=e.values[d];if(h==null){u=!1;continue}let m=r.xOf(d),f=o(h);u?t.lineTo(m,f):(t.moveTo(m,f),u=!0)}if(e.type==="area"){t.lineWidth=e.width,t.strokeStyle=e.color,t.stroke(),t.lineTo(r.xOf(c-1),n.y+n.h),t.lineTo(r.xOf(l),n.y+n.h),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=e.color,t.fill(),t.restore();return}t.lineWidth=e.width,t.strokeStyle=e.color,e.dash&&t.setLineDash(e.dash),t.lineJoin="round",t.stroke(),t.setLineDash([])}drawMarkers(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip(),t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle";for(let o of this.indicators)if(o.pane!=="separate")for(let r of o.markers||[]){if(r.index<e.start||r.index>=e.end)continue;let a={high:this.high[r.index],low:this.low[r.index]},l=r.price??(r.position==="below"?a.low:a.high),c=e.xOf(r.index),u=e.toY(l)+(r.position==="below"?9:-9),d=r.position==="below"?1:-1;t.fillStyle=r.color,t.beginPath(),t.moveTo(c,u),t.lineTo(c-4,u-d*6),t.lineTo(c+4,u-d*6),t.closePath(),t.fill(),r.text&&(t.fillStyle=r.color,t.fillText(r.text,c,u+d*10))}t.restore()}drawSeparatePanes(t,e){let n=e.layout;for(let o=0;o<n.separate.length;o++){let r=n.separate[o],a=n.separateRect[o],l=e.paneExtents[o]||this.paneExtent(r),c=this.axisScale(l,a.y,a.h),u=l.min<=0&&l.max>=0?c.toY(0):a.y+a.h,d=yn(l.max-l.min,I(a.h/48,2,4)),h=I(Number.isFinite(r.precision)?r.precision:2,wi(d),8);t.fillStyle=this.options.gridColor,t.fillRect(a.x,a.y-3,a.w,1),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.strokeStyle=this.options.gridColor;let m=Math.ceil(l.min/d)*d;for(let v=m;v<=l.max;v+=d){let b=Math.round(c.toY(v))+.5;t.beginPath(),t.moveTo(a.x,b),t.lineTo(e.layout.plotRight,b),t.stroke(),t.fillStyle=this.ui.base,t.fillText(this.priceLabel(v,h),this.width-8,b)}t.save(),t.beginPath(),t.rect(a.x,a.y,a.w,a.h),t.clip();for(let v of r.levels||[]){if(v.value<l.min||v.value>l.max)continue;let b=Math.round(c.toY(v.value))+.5;t.strokeStyle=v.color,t.setLineDash(v.dash||[]),t.beginPath(),t.moveTo(a.x,b),t.lineTo(e.layout.plotRight,b),t.stroke()}t.setLineDash([]);for(let v of r.plots)this.drawSeries(t,v,a,c.toY,e,u);t.restore();let f=0;for(let v of r.plots)if(v.type!=="histogram")for(let b=e.end-1;b>=e.start;b--){let y=v.values[b];if(y==null)continue;t.fillStyle=v.color,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left";let g=I(c.toY(y)+f,a.y+8,a.y+a.h-8);t.fillText(this.priceLabel(y,h),e.layout.plotRight+6,g),f+=11;break}}}drawAxes(t,e){let n=e.layout;t.fillStyle=he.border,t.fillRect(n.plotRight,0,1,this.height),t.fillRect(0,this.height-n.padBottom,this.width,1);let o=this.timeTicks(e),r=this.isIntraday();t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle",t.fillStyle=this.ui.base;let a=null;for(let l of o){let c=e.xOf(l);if(c<n.plotLeft+22||c>n.plotRight-22)continue;let u;if(this.meta.interval==="1wk"||this.meta.interval==="1mo")u=this.formatCached("month",this.times[l]);else if(r){let d=this.formatCached("dayKey",this.times[l]);u=d!==a?this.formatCached("day",this.times[l]):this.formatCached("time",this.times[l]),a=d}else u=this.formatCached("day",this.times[l]);t.fillText(u,c,this.height-n.padBottom/2)}}drawLastPrice(t,e){let n=this.count-1;if(n<0)return;let o=Number.isFinite(this.lastPrice)?this.lastPrice:this.close[n],r=e.toY(o),a=e.layout.candleRect;if(r<a.y||r>a.y+a.h)return;let c=this.close[n]>=this.open[n]?this.options.upColor:this.options.downColor;t.strokeStyle=c,t.globalAlpha=.6,t.setLineDash([3,3]),t.beginPath(),t.moveTo(e.layout.plotLeft,Math.round(r)+.5),t.lineTo(e.layout.plotRight,Math.round(r)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let u=this.priceLabel(o);t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let d=Math.min(e.layout.padRight-2,Math.max(40,t.measureText(u).width+12));t.fillStyle=c,t.fillRect(e.layout.plotRight+1,r-9,d,18),t.fillStyle="#0f131a",t.textAlign="center",t.textBaseline="middle",t.fillText(u,e.layout.plotRight+1+d/2,r)}drawDrawings(t,e){if(this.drawings.length){t.save(),t.beginPath(),t.rect(e.layout.plotLeft,e.layout.padTop,e.layout.plotRight-e.layout.plotLeft,this.lastPaneBottom(e.layout)-e.layout.padTop),t.clip();for(let n of this.drawings)this.drawDrawing(t,n,e,n.id===this.selectedId);t.restore(),this.drawDrawingScaleTags(t,e)}}positionTagYs(t){let e=[];for(let n of this.drawings){if(n.type!=="longpos"&&n.type!=="shortpos")continue;let o=this.positionLevels(n);if(o)for(let r of[o.entry,o.target,o.stop]){let a=t.toY(r);Number.isFinite(a)&&e.push(a)}}return e}drawDrawingScaleTags(t,e){let{layout:n}=e,o=Number.isFinite(this.lastPrice)?e.toY(this.lastPrice):null;for(let r of this.drawings){if(r.type!=="longpos"&&r.type!=="shortpos")continue;let a=this.positionLevels(r);if(!a)continue;let l=r.settings||{};if(l.showLabels===!1)continue;let c=[];for(let[u,d,h]of[[a.entry,l.entryColor||this.ui.strong,"entry"],[a.target,l.profitColor||this.options.upColor,"target"],[a.stop,l.lossColor||this.options.downColor,"stop"]]){let m=e.toY(u);!Number.isFinite(m)||m<n.candleRect.y||m>n.candleRect.y+n.candleRect.h||o!=null&&Math.abs(o-m)<14||c.some(f=>Math.abs(f-m)<13)||(c.push(m),this.axisTag(t,e,m,this.priceLabel(u),d))}}}drawDrawing(t,e,n,o){let{xOf:r,toY:a}=n,l=vi(e),c=o?"#ffffff":l.color,u=this.ui.strong,d=r(this.anchorIndex(e.p1)),h=a(e.p1.price),m=e.p2||e.p1,f=r(this.anchorIndex(m)),v=a(m.price);if(t.lineWidth=o?l.width+.6:l.width,t.strokeStyle=c,t.fillStyle=ht(l.color,.08),e.type==="hline"){t.setLineDash(l.dash),t.beginPath(),t.moveTo(n.layout.plotLeft,h),t.lineTo(n.layout.plotRight,h),t.stroke(),t.setLineDash([]),this.axisTag(t,n,h,this.priceLabel(e.p1.price),c),o&&(t.fillStyle=u,t.beginPath(),t.arc(n.layout.plotRight-7,h,3.5,0,Math.PI*2),t.fill());return}if(e.type==="trendline"||e.type==="measure"){if(t.setLineDash(l.dash),t.beginPath(),t.moveTo(d,h),t.lineTo(f,v),t.stroke(),t.setLineDash([]),o){t.fillStyle=u;for(let[x,S]of[[d,h],[f,v]])t.beginPath(),t.arc(x,S,3.5,0,Math.PI*2),t.fill()}if(e.type==="measure"){let x=m.price-e.p1.price,S=e.p1.price?x/e.p1.price*100:0,M=Math.round(this.anchorIndex(m)-this.anchorIndex(e.p1)),k=x>=0?"+":"",C=[`${k}${this.priceLabel(x)} (${k}${S.toFixed(2)}%)`,`${M} bars`],T=(d+f)/2,P=Math.min(h,v)-34;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let N=Math.max(...C.map(L=>t.measureText(L).width))+16;t.fillStyle="rgba(19, 23, 34, 0.92)",t.fillRect(T-N/2,P-8,N,34),t.strokeStyle=c,t.lineWidth=1,t.strokeRect(T-N/2,P-8,N,34),t.fillStyle=x>=0?"#26a69a":"#ef5350",t.textAlign="center",t.textBaseline="middle",t.fillText(C[0],T,P+2),t.fillStyle=this.ui.base,t.fillText(C[1],T,P+17)}return}if(e.type==="longpos"||e.type==="shortpos"){let x=this.positionMetrics(e);if(!x)return;let{levels:S,long:M,qty:k,rr:C,pnl:T,pnlAt:P,settings:N,outcome:L}=x,D=a(S.entry),A=a(S.stop),B=a(S.target),H=this.positionBounds(e,n),$=I(H.left,n.layout.plotLeft,n.layout.plotRight),K=I(H.right,n.layout.plotLeft,n.layout.plotRight);if(K-$<1)return;let lt=Math.min(D,B),ft=Math.max(D,B),mt=Math.min(D,A),St=Math.max(D,A),vt=typeof N.profitColor=="string"?N.profitColor:this.options.upColor,wt=typeof N.lossColor=="string"?N.lossColor:this.options.downColor,Oe=typeof N.entryColor=="string"?N.entryColor:this.ui.strong,ue=N.showLabels!==!1,Tt=L?I(n.xOf(L.index),$,K):K,ut=Math.max($,Tt);t.save(),t.fillStyle=ht(vt,.16),t.fillRect($,lt,ut-$,Math.max(1,ft-lt)),t.fillStyle=ht(wt,.16),t.fillRect($,mt,ut-$,Math.max(1,St-mt)),L&&ut<K&&(t.fillStyle="rgba(120, 123, 134, 0.07)",t.fillRect(ut,lt,K-ut,Math.max(1,ft-lt)),t.fillRect(ut,mt,K-ut,Math.max(1,St-mt))),t.setLineDash([5,4]),t.lineWidth=I(Number(N.lineWidth)||1,.5,8);let de=(O,V)=>{t.strokeStyle=V,t.beginPath(),t.moveTo($,Math.round(O)+.5),t.lineTo(K,Math.round(O)+.5),t.stroke()};de(B,vt),de(A,wt),de(D,Oe),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let R=O=>`${((O-S.entry)/S.entry*100).toFixed(2)}%`,F=O=>$t(2).format(Math.abs(O)),z=n.layout.plotRight-n.layout.plotLeft-12;for(let[O,V,ot]of[["Target",S.target,vt],["Stop",S.stop,wt]]){let W=a(V),q=P(V),nt=`${O} ${this.priceLabel(V)} (${R(V)}) ${q>=0?"+":"-"}${F(q)}`;t.measureText(nt).width>z&&(nt=`${O} ${this.priceLabel(V)} (${R(V)})`),t.measureText(nt).width>z&&(nt=`${O} ${this.priceLabel(V)}`);let Nt=Math.min(z+4,t.measureText(nt).width+10),Gt=Math.max(n.layout.plotLeft+2,K-Nt);t.fillStyle="rgba(19, 23, 34, 0.9)",t.fillRect(Gt,W-8,Nt,16),t.fillStyle=ot,t.fillText(nt,Gt+5,W)}let U=I(Math.round(Number(N.qtyPrecision)||0),0,6),Y=$t(U).format(k),G=`${M?"Long":"Short"} \xB7 Qty ${Y} \xB7 1:${C.toFixed(2)}`,X=L?P(L.price):null,J=L?L.hit==="target"?vt:wt:T>=0?vt:wt,it=L?`${L.hit==="target"?"TP":"SL"} hit \xB7 ${X>=0?"+":"-"}${F(X)} (${R(L.price)})`:`${T>=0?"+":"-"}${F(T)} (${R(Number.isFinite(this.lastPrice)?this.lastPrice:S.entry)})`;t.textAlign="left";let et=Math.min(lt,mt),j=Math.max(ft,St);if(ue){let O=Number.isFinite(this.lastPrice)?this.lastPrice:S.entry,V=S.entry?(O-S.entry)/S.entry*100*(M?1:-1):0,ot=`${V>=0?"+":""}${V.toFixed(2)}%`;t.font="600 10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let W=t.measureText(ot).width+11,q=I($+6,n.layout.plotLeft+2,n.layout.plotRight-W-2),Z=et+13;t.fillStyle="rgba(19, 23, 34, 0.9)",t.fillRect(q,Z-7,W,14),t.fillStyle=V>=0?vt:wt,t.fillText(ot,q+5,Z),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif"}if(L){let O=a(L.price),V=L.hit==="target"?vt:wt;t.strokeStyle=V,t.lineWidth=1,t.setLineDash([2,3]),t.beginPath(),t.moveTo(Math.round(Tt)+.5,et),t.lineTo(Math.round(Tt)+.5,j),t.stroke(),t.setLineDash([]),t.beginPath(),t.arc(Tt,O,3.6,0,Math.PI*2),t.fillStyle=V,t.fill();let ot=L.hit==="target"?"TP":"SL";t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif";let W=t.measureText(ot).width+8,q=I(Tt+6,n.layout.plotLeft+2,n.layout.plotRight-W-2);t.fillStyle="rgba(19, 23, 34, 0.92)",t.fillRect(q,O-7,W,14),t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle",t.fillStyle=V,t.fillText(ot,q+4,O),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.fillStyle=this.ui.strong}if(o){let O=et+24,V=Math.max(O+14,j-10);t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect($-1.5,O,4,V-O),t.fillRect(K-2.5,O,4,V-O),t.fillStyle=this.ui.strong;for(let ot of K-$<130?[]:[S.target,S.entry,S.stop]){let W=a(ot);W<et-1||W>j+1||(t.beginPath(),t.arc($+11,W,3.4,0,Math.PI*2),t.fill())}}t.restore();return}if(e.type==="frvp"){let x=this.volumeProfile(e);if(!x)return;let S=this.frvpSettings(e),M=Math.min(d,f),k=Math.max(d,f),C=Math.max(24,k-M),T=Math.max(8,C*(I(Number(S.width)||100,5,100)/100)),P=S.placement==="left",N=n.layout.candleRect;if(t.save(),t.fillStyle="rgba(41, 98, 255, 0.07)",t.fillRect(M,N.y,C,N.h),S.showValueArea){let A=a(x.vah),B=a(x.val);t.fillStyle=ht(S.vaColor,.1),t.fillRect(M,Math.min(A,B),C,Math.abs(B-A))}let L=Math.max(1,N.h/x.bins);for(let A=0;A<x.bins;A++){let B=x.totals[A];if(!B)continue;let H=a(x.min+(A+1)*x.step),$=B/x.peak*T*.92;t.fillStyle=A===x.poc&&S.showPoc?ht(S.pocColor,.8):ht(S.profileColor,.42),t.fillRect(P?M:k-$,H,$,Math.max(1,L-.6))}t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let D=[];S.showValueArea&&D.push(["VAH",x.vah,S.vaColor,!0],["VAL",x.val,S.vaColor,!0]),S.showPoc&&D.push(["POC",x.pocPrice,S.pocColor,!1]);for(let[A,B,H,$]of D){let K=a(B);if(t.strokeStyle=H,t.setLineDash($?[3,3]:[]),t.lineWidth=A==="POC"?1.4:1,t.beginPath(),t.moveTo(M,Math.round(K)+.5),t.lineTo(k,Math.round(K)+.5),t.stroke(),t.setLineDash([]),!S.showLabels)continue;let lt=`${A} ${this.priceLabel(B)}`,ft=Math.min(n.layout.plotRight-n.layout.plotLeft-6,t.measureText(lt).width+8),mt=Math.max(n.layout.plotLeft+2,Math.min(M,n.layout.plotRight-ft));t.fillStyle="rgba(19, 23, 34, 0.88)",t.fillRect(mt,K-8,ft,16),t.fillStyle=H,t.fillText(lt,mt+ft-4,K)}S.showValues&&(t.fillStyle=this.ui.base,t.textAlign=P?"left":"right",t.fillText($t(0).format(x.total),P?M+4:k-4,N.y+10),t.textAlign="right"),o&&(t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect(M-1.5,N.y,4,N.h),t.fillRect(k-2.5,N.y,4,N.h)),t.restore();return}let b=Math.min(d,f),y=Math.max(d,f),g=Math.min(h,v),w=Math.max(h,v);if(e.type==="rect"){t.fillRect(b,g,y-b,w-g),t.setLineDash(l.dash),t.strokeRect(b,g,y-b,w-g),t.setLineDash([]),o&&this.drawCornerHandles(t,b,g,y,w,u);return}if(e.type==="fib"){t.fillRect(b,g,y-b,w-g),t.setLineDash(l.dash),t.strokeRect(b,g,y-b,w-g),t.setLineDash([]),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let x=(e.settings||{}).showLabels!==!1;for(let S of this.fibLevels(e)){let M=e.p1.price+(m.price-e.p1.price)*S,k=a(M);t.strokeStyle=S===0||S===1?c:ht(l.color,.7),t.lineWidth=S===0||S===1?l.width:1,t.beginPath(),t.moveTo(b,k),t.lineTo(y,k),t.stroke(),x&&(t.fillStyle=this.ui.strong,t.fillText(`${S.toFixed(3).replace(/0+$/,"").replace(/\.$/,"")}  ${this.priceLabel(M)}`,y-4,k-7))}o&&this.drawCornerHandles(t,b,g,y,w,u)}}drawCornerHandles(t,e,n,o,r,a){t.save(),t.fillStyle=a,t.strokeStyle=this.options.background,t.lineWidth=1;for(let[l,c]of[[e,n],[o,n],[e,r],[o,r]])t.beginPath(),t.rect(l-3.5,c-3.5,7,7),t.fill(),t.stroke();t.restore()}volumeProfile(t){if(!this.count)return null;let e=t.p2||t.p1,n=this.anchorIndex(t.p1),o=this.anchorIndex(e),r=Math.round(Math.min(n,o)),a=Math.round(Math.max(n,o)),l=I(r,0,this.count-1),c=I(a,0,this.count-1);if(c-l<1)return null;let u=t.settings||{},d=I(Math.round(Number(u.rows)||24),4,200),h=I(Number(u.valueArea)||70,10,95)/100,m=`${l}|${c}|${this.count}|${d}|${h}`,f=this.profileCache.get(t);if(f&&f.key===m)return f.profile;let v=1/0,b=-1/0;for(let P=l;P<=c;P++)this.low[P]<v&&(v=this.low[P]),this.high[P]>b&&(b=this.high[P]);if(!(b>v))return null;let y=(b-v)/d,g=new Array(d).fill(0);for(let P=l;P<=c;P++){let N=this.volume[P]||0;if(!(N>0))continue;let L=I(Math.floor((this.low[P]-v)/y),0,d-1),D=I(Math.floor((this.high[P]-v)/y),0,d-1),A=N/(D-L+1);for(let B=L;B<=D;B++)g[B]+=A}let w=Math.max(...g);if(!(w>0))return null;let x=g.indexOf(w),S=g.reduce((P,N)=>P+N,0),M=x,k=x,C=g[x];for(;C<S*h&&(M>0||k<d-1);){let P=M>0?g[M-1]:-1,N=k<d-1?g[k+1]:-1;N>=P?(k+=1,C+=Math.max(N,0)):(M-=1,C+=Math.max(P,0))}let T={min:v,max:b,step:y,bins:d,totals:g,peak:w,total:S,poc:x,pocPrice:v+(x+.5)*y,vah:v+(k+1)*y,val:v+M*y};return this.profileCache.set(t,{key:m,profile:T}),T}axisTag(t,e,n,o,r){t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let a=Math.min(e.layout.padRight-2,Math.max(42,t.measureText(o).width+12));t.fillStyle=r,t.fillRect(e.layout.plotRight+1,n-9,a,18),t.fillStyle="#131722",t.textAlign="center",t.textBaseline="middle",t.fillText(o,e.layout.plotRight+1+a/2,n)}pointFromPixel(t,e){let n=this.geom;if(!n)return null;let o=n.offset+(t-n.layout.plotLeft)/n.layout.usableWidth*n.count-.5,r=I(o,-20,this.count+20);return{index:r,time:this.timeAt(r),price:n.toPrice(e)}}barStepMs(){if(this.barStepCache)return this.barStepCache;let t=[],e=Math.max(1,this.count-60);for(let n=e;n<this.count;n++){let o=this.times[n]-this.times[n-1];o>0&&t.push(o)}return t.sort((n,o)=>n-o),this.barStepCache=t.length?t[Math.floor(t.length/2)]:6e4,this.barStepCache}indexForTime(t){if(!this.count||!Number.isFinite(t))return null;let e=this.barStepMs(),n=this.times[0],o=this.times[this.count-1];if(t<n)return(t-n)/e;if(t>o)return this.count-1+(t-o)/e;let r=0,a=this.count-1,l=0;for(;r<=a;){let d=r+a>>1;this.times[d]<=t?(l=d,r=d+1):a=d-1}let c=Math.min(this.count-1,l+1),u=this.times[c]-this.times[l];return l+(u>0?I((t-this.times[l])/u,0,1):0)}anchorIndex(t){if(!t)return 0;if(Number.isFinite(t.time)){let e=this.indexForTime(t.time);if(e!==null)return e}return Number.isFinite(t.index)?t.index:0}timeAt(t){if(!this.count||!Number.isFinite(t))return null;let e=this.barStepMs();if(t<=0)return this.times[0]+t*e;if(t>=this.count-1)return this.times[this.count-1]+(t-(this.count-1))*e;let n=Math.floor(t),o=t-n;return this.times[n]+(this.times[n+1]-this.times[n])*o}syncDrawingAnchors(){if(this.count)for(let t of this.drawings){if(!t||!t.p1)continue;for(let n of[t.p1,t.p2])if(!(!n||typeof n!="object"))if(Number.isFinite(n.time)){let o=this.indexForTime(n.time);o!==null&&(n.index=o)}else Number.isFinite(n.index)&&n.index>=0&&n.index<this.count&&(n.time=this.times[Math.round(n.index)]);if(!yi.has(t.type))continue;let e=this.positionLevels(t);e&&(t.p2?Number.isFinite(t.p2.time)||(t.p2.time=this.timeAt(Number.isFinite(t.p2.index)?t.p2.index:t.p1.index+gt)):t.p2={index:t.p1.index+gt,time:this.timeAt(t.p1.index+gt),price:e.stop},t.p2.index>t.p1.index||(t.p2.index=t.p1.index+1))}}hitTestDrawing(t,e){let n=this.geom;if(!n||!this.drawings.length)return null;for(let o=this.drawings.length-1;o>=0;o--){let r=this.drawings[o],a=n.xOf(this.anchorIndex(r.p1)),l=n.toY(r.p1.price),c=r.p2||r.p1,u=n.xOf(this.anchorIndex(c)),d=n.toY(c.price);if(r.type==="hline"){if(Math.abs(e-l)<=5)return r}else if(r.type==="trendline"||r.type==="measure"){if(xi(t,e,a,l,u,d)<=6)return r}else if(r.type==="frvp"){let h=Math.min(a,u)-4,m=Math.max(a,u)+4,f=n.layout.candleRect;if(t>=h&&t<=m&&e>=f.y&&e<=f.y+f.h)return r}else if(r.type==="longpos"||r.type==="shortpos"){let h=this.positionLevels(r),m=h?Math.min(n.toY(h.target),n.toY(h.stop)):Math.min(l,d),f=h?Math.max(n.toY(h.target),n.toY(h.stop)):Math.max(l,d),v=this.positionBounds(r,n);if(t>=v.left-9&&t<=v.right+9&&e>=m-4&&e<=f+4)return r}else{let h=Math.min(a,u)-4,m=Math.max(a,u)+4,f=Math.min(l,d)-4,v=Math.max(l,d)+4;if(t>=h&&t<=m&&e>=f&&e<=v)return r}}return null}finalizeDrawing(){let t=this.pendingDrawing;if(this.pendingDrawing=null,!t)return;let e=t.p2||t.p1,n=this.geom,o=n&&Math.abs(n.xOf(e.index)-n.xOf(t.p1.index))>3?!0:Math.abs((e.price-t.p1.price)/(t.p1.price||1))>1e-6,r=t.type==="longpos"||t.type==="shortpos";if(!o&&!r){this.invalidateOverlay();return}if(r){let a=t.type==="longpos",l=t.p1.price,c=a?l-e.price:e.price-l,u=n?n.extent.max-n.extent.min:0,d=c>u*.015?c:Math.max(u*.08,Math.abs(l)*1e-5),h=a?l-d:l+d;t.levels={entry:l,stop:h,target:a?l+d*2:l-d*2};let m=this.anchorIndex(t.p1),f=n?n.offset+n.count-1:m+gt,v=I(Math.min(m+gt,f-1),m+2,m+gt);t.p2={index:v,time:this.timeAt(v),price:h},t.settings={...fn,...t.settings||{}}}this.drawings.push(t),this.selectedId=t.id,this.emitDrawings(),this.setTool("cursor"),this.invalidate()}newDrawing(t,e){return{id:`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,type:t,p1:e,p2:{...e}}}positionLevels(t){if(t.levels&&Number.isFinite(t.levels.entry)&&Number.isFinite(t.levels.stop))return t.levels;let e=t.p1?.price,n=t.p2?.price;if(!Number.isFinite(e)||!Number.isFinite(n)||e===n)return null;let o=t.type==="longpos",r=Math.abs(e-n);return{entry:e,stop:n,target:o?e+r*2:e-r*2}}positionBounds(t,e){let n=this.anchorIndex(t.p1),o=t.p2?this.anchorIndex(t.p2):n+gt,r=o>n?o:n+1,a=e.xOf(n),l=e.xOf(r);return{startIndex:n,endIndex:r,left:a,right:Math.max(l,a+8)}}positionSettings(t){return{...fn,...t?.settings||{}}}positionOutcome(t,e=this.positionLevels(t)){if(!e||!this.count)return null;let n=this.anchorIndex(t.p1),o=t.p2?this.anchorIndex(t.p2):n+gt,r=Math.floor(n),a=Math.floor(o),l,c;if(a===r&&r>=0&&r<this.count)l=r,c=r;else if(l=Math.max(0,r+1),c=Math.min(this.count-1,a),c<l)return null;let u=t.type==="longpos",d=`${l}|${c}|${this.count}|${e.entry}|${e.stop}|${e.target}|${this.high[c]}|${this.low[c]}`,h=this.outcomeCache.get(t);if(h&&h.key===d)return h.outcome;let m=null;for(let f=l;f<=c;f++)if(u){if(this.low[f]<=e.stop){m={hit:"stop",index:f,price:e.stop};break}if(this.high[f]>=e.target){m={hit:"target",index:f,price:e.target};break}}else{if(this.high[f]>=e.stop){m={hit:"stop",index:f,price:e.stop};break}if(this.low[f]<=e.target){m={hit:"target",index:f,price:e.target};break}}return this.outcomeCache.set(t,{key:d,outcome:m}),m}positionMetrics(t){let e=this.positionLevels(t);if(!e)return null;let n=this.positionSettings(t),o=t.type==="longpos",r=Math.abs(e.entry-e.stop),a=Math.max(0,Number(n.accountSize)||0)*(Math.max(0,Number(n.riskPercent)||0)/100),l=Math.max(1e-12,Number(n.lotSize)||1),c=r>0?Math.floor(a/r/l)*l:0,u=f=>(o?f-e.entry:e.entry-f)*c,d=r>0?Math.abs(e.target-e.entry)/r:0,h=Number.isFinite(this.lastPrice)?this.lastPrice:e.entry,m=this.positionOutcome(t,e);return{levels:e,settings:n,long:o,qty:c,rr:d,pnlAt:u,pnl:u(h),riskMoney:a,outcome:m}}frvpSettings(t){let e=t?.settings||{},n={rows:24,valueArea:70,placement:"right",width:100,showPoc:!0,showValueArea:!0,showLabels:!0,showValues:!1,profileColor:"#4c9aff",pocColor:"#f0b90b",vaColor:"#8b93a7",...e};return e.showLabels===void 0&&e.showLevels!==void 0&&(n.showLabels=e.showLevels!==!1),n}fibLevels(t){let e=t?.settings?.levels;if(Array.isArray(e)){let n=e.map(Number).filter(o=>Number.isFinite(o)&&o>=0&&o<=1);if(n.length)return[...new Set(n)].sort((o,r)=>o-r)}return gi}getDrawing(t){return this.drawings.find(e=>e.id===t)||null}updateDrawing(t,e={}){let n=this.getDrawing(t);if(!n)return;let o=n.type==="longpos";if(e.settings&&(n.settings={...n.settings||{},...e.settings}),e.points&&typeof e.points=="object")for(let r of["p1","p2"]){let a=e.points[r];if(!a||!n[r])continue;let l=Number(a.price),c=Number(a.index);n[r]={...n[r],...Number.isFinite(l)?{price:l}:{},...Number.isFinite(c)?{index:c}:{}}}if(e.levels){let a={...this.positionLevels(n)||{entry:0,stop:0,target:0}};for(let l of["entry","stop","target"]){let c=Number(e.levels[l]);Number.isFinite(c)&&(a[l]=c)}o?(a.stop>=a.entry&&(a.stop=a.entry-Math.abs(a.entry-a.stop||a.entry*1e-4)),a.target<=a.entry&&(a.target=a.entry+Math.abs(a.target-a.entry||a.entry*2e-4))):(a.stop<=a.entry&&(a.stop=a.entry+Math.abs(a.stop-a.entry||a.entry*1e-4)),a.target>=a.entry&&(a.target=a.entry-Math.abs(a.entry-a.target||a.entry*2e-4))),n.levels=a,n.p1={...n.p1,price:a.entry},n.p2={...n.p2||n.p1,price:a.stop},Number.isFinite(n.p2.time)||(n.p2.time=this.timeAt(this.anchorIndex(n.p1)+gt))}this.emitDrawings(),this.invalidate()}beginDrawingDrag(t,e){let n=this.geom;if(!n)return null;if(t.locked)return{drawingId:t.id,handle:"locked",originX:e.x,originY:e.y,start:this.pointFromPixel(e.x,e.y),origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="frvp"){let c=t.p2||t.p1,u=this.anchorIndex(t.p1),d=this.anchorIndex(c),h=n.xOf(Math.min(u,d)),m=n.xOf(Math.max(u,d));return e.x<h-9||e.x>m+9?null:{drawingId:t.id,handle:e.x<=h+7?"left":e.x>=m-7?"right":"body",originX:e.x,originY:e.y,originIndex:Math.min(u,d),originEnd:Math.max(u,d),origin:null,moved:!1}}if(t.type!=="longpos"&&t.type!=="shortpos"){let c=this.pointFromPixel(e.x,e.y);if(!c)return null;let u={drawingId:t.id,handle:"body",originX:e.x,originY:e.y,start:c,origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="hline")return u.handle="price",u;let d=t.p2||t.p1,h=n.xOf(t.p1.index),m=n.toY(t.p1.price),f=n.xOf(d.index),v=n.toY(d.price),b=(y,g)=>Math.hypot(e.x-y,e.y-g)<=13;return t.type==="trendline"||t.type==="measure"?(b(h,m)?u.handle="p1":b(f,v)&&(u.handle="p2"),u):((t.type==="rect"||t.type==="fib")&&(b(h,m)?u.handle="p1":b(f,v)?u.handle="p2":b(f,m)?u.handle="ne":b(h,v)&&(u.handle="sw")),u)}let o=this.positionLevels(t);if(!o)return null;let r=this.positionBounds(t,n);if(e.x<r.left-9||e.x>r.right+9)return null;let a=c=>Math.abs(n.toY(c)-e.y)<=7,l=e.x<=r.left+7?"left":e.x>=r.right-7?"right":a(o.target)?"target":a(o.stop)?"stop":a(o.entry)?"entry":"body";return{drawingId:t.id,handle:l,originX:e.x,originY:e.y,originIndex:this.anchorIndex(t.p1),originEnd:r.endIndex,origin:{...o},moved:!1}}dragDrawing(t,e){let n=this.dragging,o=this.getDrawing(n.drawingId);if(!o){this.dragging=null;return}if(o.locked)return;if(o.type==="frvp"){let y=t.x-n.originX;Math.abs(y)>2&&(n.moved=!0);let g=y/Math.max(1e-4,e.barWidth),w=2,x=n.originIndex,S=n.originEnd;n.handle==="body"?(x+=g,S+=g):n.handle==="left"?x=Math.min(x+g,S-w):n.handle==="right"&&(S=Math.max(S+g,x+w)),x=I(x,0,this.count-1),S=I(S,x+w,this.count-1),o.p1={...o.p1,index:x,time:this.timeAt(x)},o.p2={...o.p2||o.p1,index:S,time:this.timeAt(S)},this.invalidate();return}if(o.type!=="longpos"&&o.type!=="shortpos"){let y=n.origin;if(!y){this.dragging=null;return}let g=this.pointFromPixel(t.x,t.y);if(!g)return;let w=t.x-n.originX,x=t.y-n.originY;(Math.abs(w)>3||Math.abs(x)>3)&&(n.moved=!0);let S=g.index-n.start.index,M=g.price-n.start.price,k={...y.p1},C=y.p2?{...y.p2}:null;n.handle==="body"||n.handle==="price"?(n.handle==="body"&&(k.index+=S,C&&(C.index+=S)),k.price+=M,C&&(C.price+=M)):n.handle==="p1"?(k.index+=S,k.price+=M):n.handle==="p2"&&C?(C.index+=S,C.price+=M):n.handle==="ne"&&C?(C.index+=S,k.price+=M):n.handle==="sw"&&C&&(k.index+=S,C.price+=M);let T=this.count+60;o.p1={...o.p1,index:I(k.index,-20,T),price:k.price},o.p2&&C&&(o.p2={...o.p2,index:I(C.index,-20,T),price:C.price}),this.invalidate();return}if(!this.positionLevels(o)){this.dragging=null;return}let a=t.x-n.originX,l=t.y-n.originY;(Math.abs(a)>2||Math.abs(l)>2)&&(n.moved=!0);let c={...n.origin};if(!(n.handle==="left"||n.handle==="right")){let y=e.toPrice(t.y)-e.toPrice(n.originY);n.handle==="body"?(c.entry+=y,c.target+=y,c.stop+=y):c[n.handle]+=y}o.type==="longpos"?(c.stop=Math.min(c.stop,c.entry-Math.abs(c.entry)*1e-6),c.target=Math.max(c.target,c.entry+Math.abs(c.entry)*1e-6)):(c.stop=Math.max(c.stop,c.entry+Math.abs(c.entry)*1e-6),c.target=Math.min(c.target,c.entry-Math.abs(c.entry)*1e-6));let d=1,h=a/Math.max(1e-4,e.barWidth),m=n.originIndex??this.anchorIndex(o.p1),f=n.originEnd??m+gt;n.handle==="body"?(m+=h,f+=h):n.handle==="left"?m=Math.min(m+h,f-d):n.handle==="right"&&(f=Math.max(f+h,m+d));let v=I(m,-20,this.count+60),b=I(f,v+d,this.count+120);o.levels=c,o.p1={...o.p1,index:v,time:this.timeAt(v),price:c.entry},o.p2={...o.p2||o.p1,index:b,time:this.timeAt(b),price:c.stop},this.invalidate()}drawOverlay(){let t=this.octx;t.clearRect(0,0,this.width,this.height),!(!this.geom||!this.count)&&(this.drawLegend(t,this.geom),this.drawCrosshair(t,this.geom),this.pendingDrawing&&this.drawDrawingPreview(t,this.geom))}hoverIndex(t){if(!this.mouse.inside||this.mouse.x==null)return t.end-1;let e=I((this.mouse.x-t.layout.plotLeft)/t.layout.usableWidth,0,1);return I(Math.floor(t.offset+e*t.count),t.start,t.end-1)}drawLegend(t,e){this.legendHits=[];let n=this.mouse.inside&&this.mouse.y<e.layout.candleRect.y+e.layout.candleRect.h?this.hoverIndex(e):e.end-1;if(n<0)return;let o=n>0?this.close[n-1]:this.close[n],r=this.close[n]-o,a=o?r/o*100:0,l=r>=0?this.options.upColor:this.options.downColor;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let c=e.layout.plotLeft+8,u=e.layout.plotRight-6,d=c,h=e.layout.candleRect.y+14,m=(x,S=this.ui.base,M=8)=>{let k=t.measureText(x).width;d>c&&d+k>u&&(d=c,h+=14),t.fillStyle=S,t.fillText(x,d,h),d+=k+M},f=e.layout.usableWidth<520;m(`${this.meta.symbol||""} \xB7 ${this.meta.intervalLabel||this.meta.interval||""}`,this.ui.strong,6),!f&&this.meta.exchange&&m(`\xB7 ${this.meta.exchange}`,this.ui.muted,10);let v=this.meta.interval==="1d"||this.meta.interval==="1wk"||this.meta.interval==="1mo"?this.formatCached("dayYear",this.times[n]):this.formatCached("full",this.times[n]);f||m(v,this.ui.base,12),m(`O ${this.priceLabel(this.open[n])}`,this.ui.strong),m(`H ${this.priceLabel(this.high[n])}`,this.ui.strong),m(`L ${this.priceLabel(this.low[n])}`,this.ui.strong),m(`C ${this.priceLabel(this.close[n])}`,l);let b=r>=0?"+":"";m(`${b}${this.priceLabel(r)} (${b}${a.toFixed(2)}%)`,l,12);let y=h+16,g=[],w=this.legendHitAt(this.mouse.x,this.mouse.y);for(let x of this.indicators){if(x.pane==="separate")continue;let S=e.layout.plotLeft+8,M=S;x.name&&(t.fillStyle=this.ui.strong,t.fillText(x.name,M,y),M+=t.measureText(x.name).width+10);for(let k of x.plots){if(k.type==="histogram")continue;let C=k.values[n],T=C==null?"\u2014":this.priceLabel(C);t.fillStyle=k.color,t.fillText(k.title,M,y),M+=t.measureText(k.title).width+5,t.fillStyle=this.ui.strong,t.fillText(T,M,y),M+=t.measureText(T).width+12}x.id&&(g.push({id:x.id,x:S-4,y:y-8,w:Math.max(48,M-S),h:15}),w&&w.id===x.id&&(t.strokeStyle="#2962ff",t.lineWidth=1,t.beginPath(),t.moveTo(S,Math.round(y)+5.5),t.lineTo(Math.max(S+12,M-6),Math.round(y)+5.5),t.stroke())),y+=15}for(let x=0;x<e.layout.separate.length;x++){let S=e.layout.separate[x],M=e.layout.separateRect[x],k=I(Number.isFinite(S.precision)?S.precision:2,0,8),C=M.x+8,T=M.y+11,P=C;S.name&&(t.fillStyle=this.ui.strong,t.fillText(S.name,C,T),C+=t.measureText(S.name).width+10);for(let N of S.plots){let L=N.values[n],D=L==null?"\u2014":this.priceLabel(L,k);t.fillStyle=N.color,t.fillText(N.title,C,T),C+=t.measureText(N.title).width+5,t.fillStyle=this.ui.strong,t.fillText(D,C,T),C+=t.measureText(D).width+12}S.id&&g.push({id:S.id,x:P-4,y:T-8,w:Math.max(48,C-P),h:15})}this.legendHits=g}legendHitAt(t,e){if(t==null||e==null||!this.legendHits.length)return null;for(let n of this.legendHits)if(t>=n.x&&t<=n.x+n.w&&e>=n.y&&e<=n.y+n.h)return n;return null}drawCrosshair(t,e){if(!this.mouse.inside||this.mouse.x==null||this.mouse.y==null)return;let{x:n,y:o}=this.mouse,{layout:r}=e;if(n<r.plotLeft||n>r.plotRight||o<r.padTop||o>this.lastPaneBottom(r))return;let a=this.hoverIndex(e),l=Math.round(e.xOf(a))+.5;t.save(),t.strokeStyle=he.crosshair,t.globalAlpha=.7,t.setLineDash([4,4]),t.lineWidth=1,t.beginPath(),t.moveTo(l,r.padTop),t.lineTo(l,this.lastPaneBottom(r)),t.stroke(),t.beginPath(),t.moveTo(r.plotLeft,Math.round(o)+.5),t.lineTo(r.plotRight,Math.round(o)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let c=this.isIntraday()||this.meta.interval==="1d"?this.formatCached("full",this.times[a]):this.formatCached("dayYear",this.times[a]);t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let u=t.measureText(c).width+14,d=I(l-u/2,r.plotLeft,r.plotRight-u);t.fillStyle=he.badge,t.fillRect(d,this.height-r.padBottom+1,u,r.padBottom-2),t.fillStyle=this.ui.strong,t.textAlign="center",t.textBaseline="middle",t.fillText(c,d+u/2,this.height-r.padBottom/2);let h="";if(o<=r.candleRect.y+r.candleRect.h)h=this.priceLabel(e.toPrice(o));else if(r.volumeRect.h&&o<=r.volumeRect.y+r.volumeRect.h){let m=(r.volumeRect.y+r.volumeRect.h-o)/r.volumeRect.h;h=vn(Math.max(0,m)*e.volumeMax)}else for(let m=0;m<r.separateRect.length;m++){let f=r.separateRect[m];if(o<f.y||o>f.y+f.h)continue;let v=r.separate[m],b=e.paneExtents?.[m]||this.paneExtent(v),y=this.axisScale(b,f.y,f.h),g=Number.isFinite(v.precision)?v.precision:2;h=this.priceLabel(y.toPrice(o),g);break}if(h){let m=Math.min(r.padRight-2,Math.max(44,t.measureText(h).width+12));t.fillStyle=he.badge,t.fillRect(r.plotRight+1,o-9,m,18),t.fillStyle=this.ui.strong,t.textAlign="center",t.fillText(h,r.plotRight+1+m/2,o)}t.restore()}drawDrawingPreview(t,e){let n={...this.pendingDrawing,id:"preview"};t.save(),t.globalAlpha=.9,this.drawDrawing(t,n,e,!1),t.restore()}bindEvents(){this.canvas.addEventListener("pointerdown",t=>this.onPointerDown(t)),window.addEventListener("pointermove",t=>this.onPointerMove(t)),window.addEventListener("pointerup",t=>this.onPointerUp(t)),window.addEventListener("pointercancel",t=>this.onPointerUp(t)),this.canvas.addEventListener("wheel",t=>this.onWheel(t),{passive:!1}),this.canvas.addEventListener("dblclick",t=>{let e=this.geom,n=this.mousePoint(t);if(e&&n.x>e.layout.plotRight&&n.y>=e.layout.candleRect.y&&n.y<=e.layout.candleRect.y+e.layout.candleRect.h){this.resetPriceScale();return}this.resetView()}),this.canvas.addEventListener("pointerleave",()=>{this.panning||this.axisDrag||this.timeDrag||this.dragging||this.pendingDrawing||(this.mouse.inside=!1,this.invalidateOverlay())})}mousePoint(t){let e=this.canvas.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY-e.top}}onPointerDown(t){if(t.pointerType==="mouse"&&t.button!==0)return;let e=this.geom;if(!e)return;let n=this.mousePoint(t);if(this.stopMomentum(),t.pointerType==="touch"){if(t.preventDefault(),this.pointers.set(t.pointerId,n),this.pointers.size===2){this.beginPinch();return}if(this.pointers.size>2)return}else try{this.canvas.setPointerCapture?.(t.pointerId)}catch{}let{layout:o}=e;if(n.x>o.plotRight){if(n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){let l=this.manualScale||e.extent;this.axisDrag={pointerId:t.pointerId,startY:n.y,top:o.candleRect.y,startMin:l.min,startMax:l.max,anchor:e.toPrice(n.y)},this.canvas.style.cursor="ns-resize"}return}if(n.y>this.lastPaneBottom(o)){if(n.x<o.plotLeft)return;let{offset:l,count:c}=this.visible(),u=I((n.x-o.plotLeft)/Math.max(1,o.usableWidth),0,1);this.timeDrag={pointerId:t.pointerId,startX:n.x,startCount:c,anchor:l+u*c},this.canvas.style.cursor="ew-resize";return}if(n.x<o.plotLeft||n.y<o.padTop)return;if(this.tool==="eraser"){let l=this.hitTestDrawing(n.x,n.y);l&&!l.locked&&(this.drawings=this.drawings.filter(c=>c.id!==l.id),this.emitDrawings(),this.invalidate());return}if(bi.has(this.tool)&&this.tool!=="eraser"){let l=this.pointFromPixel(n.x,n.y);if(!l)return;if(this.tool==="hline"){let c=this.newDrawing("hline",l);c.p2=null,this.drawings.push(c),this.emitDrawings(),this.setTool("cursor"),this.invalidate();return}this.pendingDrawing=this.newDrawing(this.tool,l),this.invalidateOverlay();return}let r=this.legendHitAt(n.x,n.y);if(r){this.onLegendClick?.(r.id);return}let a=this.hitTestDrawing(n.x,n.y);if(this.selectedId=a?a.id:null,a){this.dragging=this.beginDrawingDrag(a,n),this.invalidate();return}this.beginPan(t.pointerId,n)}beginPan(t,e){let n=this.geom;if(!n)return;let o=this.manualScale||n.extent,r=typeof performance<"u"?performance.now():Date.now();this.panning={pointerId:t,startX:e.x,startY:e.y,lastX:e.x,lastY:e.y,lastT:r,vx:0,vy:0,startOffset:this.view.offset,startMin:o.min,startMax:o.max,count:this.view.count,axisHeight:Math.max(1,n.layout.candleRect.h),plotsWidth:Math.max(1,n.layout.usableWidth)},this.canvas.style.cursor="grabbing"}startMomentum(){let t=this.panning;if(!t||Math.hypot(t.vx,t.vy)<.12)return;let e={vx:t.vx,vy:t.vy};this.momentum=e;let n=()=>{if(this.momentum!==e)return;let o=this.geom,{count:r}=this.visible(),a=o?Math.max(1,o.layout.usableWidth):t.plotsWidth,l=o?Math.max(1,o.layout.candleRect.h):t.axisHeight;this.view.offset=this.clampOffset(this.view.offset-e.vx*16/a*r,r);let c=this.manualScale||(o?o.extent:null),u=e.vy*16;if(c&&Math.abs(u)>.2){let d=u/l*(c.max-c.min);this.manualScale={min:c.min+d,max:c.max+d}}if(this.invalidate(),e.vx*=.92,e.vy*=.92,Math.abs(e.vx)<.02&&Math.abs(e.vy)<.02){this.momentum=null;return}this.raf(n)};this.raf(n)}stopMomentum(){this.momentum=null}onPointerMove(t){let e=this.mousePoint(t);if(t.pointerType==="touch"&&(this.pointers.has(t.pointerId)&&this.pointers.set(t.pointerId,e),this.pinch)){t.preventDefault(),this.updatePinch();return}this.mouse.x=e.x,this.mouse.y=e.y,this.mouse.inside=e.x>=0&&e.y>=0&&e.x<=this.width&&e.y<=this.height;let n=this.geom;if(this.axisDrag&&n){let o=this.axisDrag,r=e.y-o.startY,a=o.startMax-o.startMin,l=I((o.startY-o.top)/Math.max(1,n.layout.candleRect.h),0,1),c=Math.exp(I(r,-800,800)*.004),u=Math.max(a*c,Math.abs(a)*1e-4,1e-9);this.manualScale={min:o.anchor-(1-l)*u,max:o.anchor+l*u},this.invalidate();return}if(this.timeDrag&&n){let o=this.timeDrag,r=e.x-o.startX,a=Math.exp(I(r,-800,800)*.004),l=I(o.startCount/a,dt,Math.max(dt,this.count)),c=I((o.startX-n.layout.plotLeft)/Math.max(1,n.layout.usableWidth),0,1);this.view.count=l,this.view.offset=this.clampOffset(o.anchor-c*l,l),this.invalidate();return}if(this.dragging&&n){this.dragDrawing(e,n);return}if(this.pendingDrawing&&n){let o=this.pointFromPixel(e.x,e.y);o&&(this.pendingDrawing.p2=o),this.invalidateOverlay();return}if(this.panning&&n){let o=this.panning,r=e.x-o.startX,a=e.y-o.startY,l=typeof performance<"u"?performance.now():Date.now(),c=Math.max(1,l-o.lastT);o.vx=o.vx*.65+(e.x-o.lastX)/c*.35,o.vy=o.vy*.65+(e.y-o.lastY)/c*.35,o.lastX=e.x,o.lastY=e.y,o.lastT=l;let u=r/o.plotsWidth*o.count;if(this.view.offset=this.clampOffset(o.startOffset-u,o.count),Math.abs(a)>=1){let d=o.startMax-o.startMin,h=a/o.axisHeight*d;this.manualScale={min:o.startMin+h,max:o.startMax+h}}this.invalidate();return}if(n){let o=e.x>n.layout.plotRight&&e.y>=n.layout.candleRect.y&&e.y<=n.layout.candleRect.y+n.layout.candleRect.h,r=e.x>=n.layout.plotLeft&&e.y>this.lastPaneBottom(n.layout),a=this.tool==="cursor"&&!o&&!r&&this.hitTestDrawing(e.x,e.y);this.canvas.style.cursor=this.legendHitAt(e.x,e.y)?"pointer":o?"ns-resize":r?"ew-resize":a?"move":this.tool==="cursor"?"crosshair":"copy"}this.invalidateOverlay()}onPointerUp(t){if(t.pointerType==="touch"&&(this.pointers.delete(t.pointerId),this.pinch)){this.pinch=null;let e=[...this.pointers.entries()][0];if(e){this.beginPan(e[0],e[1]);return}}try{this.canvas.hasPointerCapture?.(t.pointerId)&&this.canvas.releasePointerCapture(t.pointerId)}catch{}if(this.axisDrag){this.axisDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.timeDrag){this.timeDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.pendingDrawing){this.finalizeDrawing();return}if(this.dragging){let e=this.dragging;this.dragging=null,e.moved?this.emitDrawings():this.onDrawingClick?.(e.drawingId),this.invalidate();return}this.panning&&(this.startMomentum(),this.panning=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy")}beginPinch(){let t=[...this.pointers.values()];if(t.length<2)return;let e=this.geom;this.panning=null,this.axisDrag=null,this.timeDrag=null,this.dragging=null,this.pendingDrawing=null;let[n,o]=t,r={x:(n.x+o.x)/2,y:(n.y+o.y)/2},{offset:a,count:l}=this.visible(),c=this.manualScale||(e?e.extent:null),u=e?I((r.x-e.layout.plotLeft)/Math.max(1,e.layout.usableWidth),0,1):.5,d=e?I((r.y-e.layout.candleRect.y)/Math.max(1,e.layout.candleRect.h),0,1):.5;this.pinch={startDx:Math.max(1,Math.abs(n.x-o.x)),startDy:Math.max(1,Math.abs(n.y-o.y)),startCount:l,anchor:a+u*l,ratio:u,startScale:c?{min:c.min,max:c.max}:null,priceRatio:d,priceAnchor:c?c.max-d*(c.max-c.min):null}}updatePinch(){let t=[...this.pointers.values()];if(t.length<2||!this.pinch)return;let[e,n]=t,o=Math.max(1,Math.abs(e.x-n.x)),r=Math.max(1,Math.abs(e.y-n.y)),a=this.pinch,l=this.count,c=this.geom,u={x:(e.x+n.x)/2,y:(e.y+n.y)/2},d=c?I((u.x-c.layout.plotLeft)/Math.max(1,c.layout.usableWidth),0,1):a.ratio;if(l){let h=I(a.startCount*(a.startDx/o),dt,l);this.view.count=h,this.view.offset=this.clampOffset(a.anchor-d*h,h)}if(a.startScale&&Number.isFinite(a.priceAnchor)&&c){let h=a.startScale.max-a.startScale.min,m=Math.max(h*(a.startDy/r),Math.abs(h)*1e-4,1e-9),f=I((u.y-c.layout.candleRect.y)/Math.max(1,c.layout.candleRect.h),0,1);this.manualScale={min:a.priceAnchor-(1-f)*m,max:a.priceAnchor+f*m}}this.invalidate()}onWheel(t){let e=this.geom;if(!e)return;let n=this.mousePoint(t),{layout:o}=e;if(t.shiftKey&&n.x>=o.plotLeft&&n.x<=o.plotRight&&n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){t.preventDefault();let f=this.manualScale||e.extent,v=f.max-f.min,b=I((n.y-o.candleRect.y)/Math.max(1,o.candleRect.h),0,1),y=f.max-b*v,g=t.deltaMode===1?t.deltaY*16:t.deltaY||t.deltaX,w=Math.exp(g*.0016),x=Math.max(v*w,Math.abs(v)*1e-4,1e-9);this.manualScale={min:y-(1-b)*x,max:y+b*x},this.invalidate();return}if(n.x>o.plotRight){if(n.y<o.candleRect.y||n.y>o.candleRect.y+o.candleRect.h)return;t.preventDefault();let f=this.manualScale||e.extent,v=f.max-f.min,b=(f.min+f.max)/2,y=t.deltaMode===1?t.deltaY*16:t.deltaY,g=Math.exp(y*.0016),w=Math.max(v*g,Math.abs(v)*1e-4,1e-9);this.manualScale={min:b-w/2,max:b+w/2},this.invalidate();return}if(n.x<o.plotLeft)return;t.preventDefault();let r=this.count,{offset:a,count:l}=this.visible(),c=t.deltaMode===1?t.deltaY*16:t.deltaY,u=Math.exp(c*.0016),d=I(l*u,dt,r),h=I((n.x-e.layout.plotLeft)/e.layout.usableWidth,0,1),m=a+h*l;this.view.count=d,this.view.offset=this.clampOffset(m-h*d,d),this.invalidate()}zoomBy(t){let e=this.count;if(!e)return;let{offset:n,count:o}=this.visible(),r=n+o/2,a=I(o*t,dt,e);this.view.count=a,this.view.offset=this.clampOffset(r-a/2,a),this.invalidate()}scrollBy(t){if(!this.count)return;let{offset:n,count:o}=this.visible(),r=Math.max(1,Math.round(o*.25));this.view.offset=this.clampOffset(n+t*r,o),this.invalidate()}snapshot(){return this.canvas.toDataURL("image/png")}};var be={};fi(be,{add:()=>Ii,adx:()=>Xe,atr:()=>ge,bbands:()=>Ci,change:()=>Si,crossover:()=>Ti,crossunder:()=>Ni,donchian:()=>Ai,ema:()=>Bt,highest:()=>Ve,last:()=>zi,lowest:()=>Ye,macd:()=>He,multiply:()=>Ri,obv:()=>Ei,rma:()=>Mt,roc:()=>Mi,rsi:()=>We,scale:()=>Fi,sma:()=>kt,stdev:()=>wn,stochastic:()=>je,subtract:()=>Pi,supertrend:()=>Di,trueRange:()=>xn,vwap:()=>ki,wma:()=>Li});function kt(i,t){let e=new Array(i.length).fill(null),n=[],o=0;for(let r=0;r<i.length;r++){let a=i[r];if(a==null||!Number.isFinite(a)){n.length=0,o=0;continue}n.push(a),o+=a,n.length>t&&(o-=n.shift()),n.length===t&&(e[r]=o/t)}return e}function Bt(i,t){let e=new Array(i.length).fill(null),n=2/(t+1),o=[],r=null;for(let a=0;a<i.length;a++){let l=i[a];if(!(l==null||!Number.isFinite(l))){if(r==null){o.push(l),o.length===t&&(r=o.reduce((c,u)=>c+u,0)/t,e[a]=r);continue}r=l*n+r*(1-n),e[a]=r}}return e}function Mt(i,t){let e=new Array(i.length).fill(null),n=1/t,o=[],r=null;for(let a=0;a<i.length;a++){let l=i[a];if(!(l==null||!Number.isFinite(l))){if(r==null){o.push(l),o.length===t&&(r=o.reduce((c,u)=>c+u,0)/t,e[a]=r);continue}r=l*n+r*(1-n),e[a]=r}}return e}function We(i,t=14){let e=new Array(i.length).fill(null),n=new Array(i.length).fill(null);for(let a=1;a<i.length;a++){let l=i[a-1],c=i[a];if(l==null||c==null)continue;let u=c-l;e[a]=Math.max(u,0),n[a]=Math.max(-u,0)}let o=Mt(e,t),r=Mt(n,t);return o.map((a,l)=>{let c=r[l];return a==null||c==null?null:c===0?100:100-100/(1+a/c)})}function wn(i,t,e=!0){let n=new Array(i.length).fill(null),o=[],r=0,a=0;for(let l=0;l<i.length;l++){let c=i[l];if(c==null||!Number.isFinite(c)){o.length=0,r=0,a=0;continue}if(o.push(c),r+=c,a+=c*c,o.length>t){let u=o.shift();r-=u,a-=u*u}if(o.length===t){let u=r/t,d=a/t-u*u,h=e?t:t-1,m=d*(t/h);n[l]=Math.sqrt(Math.max(m,0))}}return n}function Ci(i,t=20,e=2){let n=kt(i,t),o=wn(i,t);return{basis:n,upper:n.map((r,a)=>r==null?null:r+e*o[a]),lower:n.map((r,a)=>r==null?null:r-e*o[a])}}function He(i,t=12,e=26,n=9){let o=Bt(i,t),r=Bt(i,e),a=o.map((u,d)=>u==null||r[d]==null?null:u-r[d]),l=Bt(a,n),c=a.map((u,d)=>u==null||l[d]==null?null:u-l[d]);return{line:a,signal:l,histogram:c}}function xn(i,t,e){let n=new Array(e.length).fill(null);for(let o=0;o<e.length;o++)if(!(i[o]==null||t[o]==null||e[o]==null)){if(o===0||e[o-1]==null){n[o]=i[o]-t[o];continue}n[o]=Math.max(i[o]-t[o],Math.abs(i[o]-e[o-1]),Math.abs(t[o]-e[o-1]))}return n}function ge(i,t,e,n=14){return Mt(xn(i,t,e),n)}function Ve(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let r=i[o];if(r==null){n=[];continue}n.push(r),n.length>t&&n.shift(),e[o]=Math.max(...n)}return e}function Ye(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let r=i[o];if(r==null){n=[];continue}n.push(r),n.length>t&&n.shift(),e[o]=Math.min(...n)}return e}function Si(i,t=1){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null?null:e-o})}function Mi(i,t=9){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null||o===0?null:(e-o)/o*100})}function ki(i,t,e,n){let o=new Array(e.length).fill(null),r=0,a=0;for(let l=0;l<e.length;l++){if(i[l]==null||t[l]==null||e[l]==null)continue;let c=(i[l]+t[l]+e[l])/3;r+=c*(n[l]||0),a+=n[l]||0,a>0&&(o[l]=r/a)}return o}function je(i,t,e,n=14,o=3,r=3){let a=Ve(i,n),l=Ye(t,n),c=e.map((h,m)=>{if(h==null||a[m]==null||l[m]==null)return null;let f=a[m]-l[m];return f===0?50:(h-l[m])/f*100}),u=kt(c,o),d=kt(u,r);return{k:u,d}}function Li(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let r=i[o];if(r==null||!Number.isFinite(r)){n.length=0;continue}if(n.push(r),n.length>t&&n.shift(),n.length===t){let a=0,l=0;for(let c=0;c<t;c++)a+=n[c]*(c+1),l+=c+1;e[o]=a/l}}return e}function Ei(i,t){let e=new Array(i.length).fill(null),n=0;for(let o=0;o<i.length;o++)if(i[o]!=null){if(o>0&&i[o-1]!=null){let r=i[o]-i[o-1];r>0?n+=t[o]||0:r<0&&(n-=t[o]||0)}e[o]=n}return e}function Xe(i,t,e,n=14){let o=e.length,r=new Array(o).fill(null),a=new Array(o).fill(null),l=new Array(o).fill(null);for(let b=1;b<o;b++){if(i[b]==null||t[b]==null||e[b]==null)continue;let y=i[b]-i[b-1],g=t[b-1]-t[b];r[b]=y>g&&y>0?y:0,a[b]=g>y&&g>0?g:0,l[b]=Math.max(i[b]-t[b],Math.abs(i[b]-e[b-1]),Math.abs(t[b]-e[b-1]))}let c=Mt(l,n),u=Mt(r,n),d=Mt(a,n),h=(b,y)=>b==null||c[y]==null||c[y]===0?null:100*b/c[y],m=u.map((b,y)=>h(b,y)),f=d.map((b,y)=>h(b,y)),v=m.map((b,y)=>{let g=f[y];return b==null||g==null||b+g===0?null:100*Math.abs(b-g)/(b+g)});return{adx:Mt(v,n),plusDI:m,minusDI:f}}function Ai(i,t,e=20){let n=Ve(i,e),o=Ye(t,e),r=n.map((a,l)=>a==null||o[l]==null?null:(a+o[l])/2);return{upper:n,middle:r,lower:o}}function Di(i,t,e,n=3,o=10){let r=e.length,a=ge(i,t,e,o),l=new Array(r).fill(null),c=new Array(r).fill(null),u=new Array(r).fill(null),d=new Array(r).fill(null);for(let h=0;h<r;h++){if(a[h]==null||i[h]==null||t[h]==null||e[h]==null)continue;let m=(i[h]+t[h])/2,f=m+n*a[h],v=m-n*a[h];h===0||l[h-1]==null||c[h-1]==null?(l[h]=f,c[h]=v,d[h]=1):(l[h]=f<l[h-1]||e[h-1]>l[h-1]?f:l[h-1],c[h]=v>c[h-1]||e[h-1]<c[h-1]?v:c[h-1],e[h]>l[h-1]?d[h]=1:e[h]<c[h-1]?d[h]=-1:d[h]=d[h-1]??1),u[h]=d[h]===1?c[h]:l[h]}return{line:u,upper:l,lower:c,direction:d}}function Ti(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],r=t[n-1],a=t[n];return e==null||o==null||r==null||a==null?!1:o<=r&&e>a})}function Ni(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],r=t[n-1],a=t[n];return e==null||o==null||r==null||a==null?!1:o>=r&&e<a})}function Ii(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e+t[n])}function Pi(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e-t[n])}function Ri(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e*t[n])}function Fi(i,t){return i.map(e=>e==null?null:e*t)}function zi(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}var Cn=["#4c9aff","#f2c14e","#a78bfa","#22c3e6","#ff9f43","#26a69a","#ef5350"];function $i(i){if(!Array.isArray(i)&&!ArrayBuffer.isView(i))throw new Error("plot() expects an array of numbers (one per candle).");let t=new Array(i.length);for(let e=0;e<i.length;e++){let n=i[e];t[e]=typeof n=="number"&&Number.isFinite(n)?n:null}return t}function Kt(i,t,e={},n={}){let o=[],r=[],a=[],l=[],c=[],u=[],d=[],h=i.pane==="separate"?"separate":"overlay",m=null,f=0,v=t.close.length,b=(L={})=>{L.pane&&(h=L.pane==="separate"?"separate":"overlay"),Number.isFinite(L.precision)&&(m=L.precision)},y=(L,D,A={})=>{f+=1,o.push({type:L,values:$i(D),title:A.title||L,color:A.color||Cn[o.length%Cn.length],colorUp:A.colorUp||"#26a69a",colorDown:A.colorDown||"#ef5350",width:Number.isFinite(A.width)?A.width:1.5,dash:Array.isArray(A.dash)?A.dash:null})},g=(L,D)=>y("line",L,D),w=(L,D)=>y("area",L,D),x=(L,D)=>y("histogram",L,D),S=(L,D={})=>{typeof L=="number"&&Number.isFinite(L)&&r.push({value:L,color:D.color||"#5c6270",dash:[4,4]})},M=L=>{for(let D of L||[])D&&typeof D=="object"?S(D.value,D):S(D)},k=(L,D,A,B,H={})=>{f+=1,[L,D,A,B].every($=>Number.isFinite(Number($)))&&c.push({x1:Number(L),x2:Number(D),top:Number(A),bottom:Number(B),color:H.color||"#2962ff",opacity:Number.isFinite(H.opacity)?H.opacity:.15,border:H.border||null,borderOpacity:Number.isFinite(H.borderOpacity)?H.borderOpacity:.8,borderWidth:Number.isFinite(H.borderWidth)?H.borderWidth:1})},C=(L,D,A,B,H={})=>{f+=1,[L,D,A,B].every($=>Number.isFinite(Number($)))&&u.push({x1:Number(L),y1:Number(D),x2:Number(A),y2:Number(B),color:H.color||"#787b86",width:Number.isFinite(H.width)?H.width:1,dash:Array.isArray(H.dash)?H.dash:null})},T=(L,D,A={})=>{f+=1,!(!Number.isFinite(Number(L))||!Number.isFinite(Number(D)))&&d.push({x:Number(L),y:Number(D),text:A.text==null?"":String(A.text),color:A.color||"#dfe4ee",align:A.align==="left"?"left":A.align==="center"?"center":"right",size:Number.isFinite(A.size)?A.size:10,background:A.background||null})},P=(L,D={})=>{f+=1;let A=Number(L);!Number.isInteger(A)||A<0||A>=v||a.push({index:A,price:Number.isFinite(D.price)?D.price:null,text:D.text==null?"":String(D.text),color:D.color||"#f2c14e",position:D.position==="below"?"below":"above"})},N={number(L,D){l.some(B=>B.label===L)||l.push({label:L,type:"number",default:D});let A=e[L];return A!=null&&A!==""&&Number.isFinite(Number(A))?Number(A):D},bool(L,D){l.some(B=>B.label===L)||l.push({label:L,type:"bool",default:!!D});let A=e[L];return A==null||A===""?!!D:A===!0||A==="true"||A===1},string(L,D){l.some(B=>B.label===L)||l.push({label:L,type:"string",default:String(D??"")});let A=e[L];return A==null?D:String(A)}};try{new Function("candles","ta","input","plot","area","histogram","levels","hline","indicator","marker","box","seg","label","ctx",i.code)(t,be,N,g,w,x,M,S,b,P,k,C,T,n||{})}catch(L){return{ok:!1,error:L&&L.message?L.message:String(L)}}if(!f&&!i.allowEmpty)return{ok:!1,error:"The script produced no output. Call plot(), area(), histogram(), marker() or box()."};for(let L of o)L.values=L.values.slice(0,v);return{ok:!0,pane:h,plots:o,levels:r,markers:a,boxes:c,lines:u,labels:d,precision:m,inputs:l,name:i.name}}var qe=`// Scripting API ------------------------------------------------------------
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
`,Lt=`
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
`,Et=[{id:"builtin:volume",name:"Volume",short:"VOL",pane:"separate",code:`indicator({ pane: 'separate', precision: 0 })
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
${Lt}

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
${Lt}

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
`},{id:"builtin:lux-orderblocks",name:"Order Blocks [LuxAlgo]",short:"OB",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })
${Lt}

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
`},{id:"builtin:lux-marketstructure",name:"Market Structure (BOS / CHoCH) [LuxAlgo]",short:"MS",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })
${Lt}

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
`},{id:"builtin:lux-sr",name:"Support & Resistance Levels with Breaks [LuxAlgo]",allowEmpty:!0,short:"S/R",pane:"overlay",code:`indicator({ pane: 'overlay' })
${Lt}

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
`},{id:"builtin:lux-trendlines",name:"Trendlines with Breaks [LuxAlgo]",allowEmpty:!0,short:"TL",pane:"overlay",code:`indicator({ pane: 'overlay' })
${Lt}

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
`},{id:"builtin:lux-eqhl",name:"Equal Highs & Lows [LuxAlgo]",allowEmpty:!0,short:"EQH/EQL",pane:"overlay",code:`indicator({ pane: 'overlay' })
${Lt}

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
`},{id:"builtin:sessions",name:"Trading Sessions",short:"SESSIONS",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })

// Trading Sessions, ported from the TradingView sessions indicator.
// Wall-clock times come from IANA zones, so London/New York automatically
// follow daylight-saving changes (no fixed GMT offsets).
const interval = String(ctx.meta && ctx.meta.interval || '')
if (interval === '1d' || interval === '1wk' || interval === '1mo') return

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
    // A live pool runs to the current bar (its lineEnd), not just to the last
    // contact bar. Drawing the shaded box to the same edge as its level line
    // keeps the zone attached to the live right edge on every timeframe
    // instead of looking truncated for a different number of bars on each.
    const end = Math.max(zone.right, zone.lineEnd == null ? zone.right : zone.lineEnd)
    box(zone.left, end, top, bottom, {
      color: color,
      opacity: 0.15,
      border: color,
      borderOpacity: 0.75,
      borderWidth: 1,
    })
    // The level line (and its volume label) runs to the current bar until the
    // pool is mitigated.
    const level = bull ? top : bottom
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
`},{id:"builtin:lux-voids",name:"Liquidity Voids [LuxAlgo]",short:"VOID",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })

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
`},{id:"builtin:lux-premium-discount",name:"Premium / Discount Zones [LuxAlgo]",short:"P/D",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })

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
`},{id:"builtin:lux-killzones",name:"ICT Killzones [LuxAlgo]",short:"KZ",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })

// Killzones are intraday windows: a daily bar cannot show an hour range, and
// drawing the 00:00 session on it would be wrong. Skip the study cleanly on
// daily and higher instead of painting a misleading Asia box.
const killzoneInterval = String(ctx.meta && ctx.meta.interval || '')
if (killzoneInterval === '1d' || killzoneInterval === '1wk' || killzoneInterval === '1mo') return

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
`},{id:"builtin:lux-divergences",name:"Divergences (RSI) [LuxAlgo]",short:"DIV",pane:"overlay",allowEmpty:!0,code:`indicator({ pane: 'overlay' })
${Lt}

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
`}];var Bi=[["XAUUSD","Gold / U.S. Dollar","FX","Commodity"],["EURUSD","Euro / U.S. Dollar","FX","Currency"],["GBPUSD","British Pound / U.S. Dollar","FX","Currency"],["USDJPY","U.S. Dollar / Japanese Yen","FX","Currency"],["AUDUSD","Australian Dollar / U.S. Dollar","FX","Currency"],["USDCAD","U.S. Dollar / Canadian Dollar","FX","Currency"],["USDCHF","U.S. Dollar / Swiss Franc","FX","Currency"],["NZDUSD","New Zealand Dollar / U.S. Dollar","FX","Currency"],["AUDCAD","Australian Dollar / Canadian Dollar","FX","Currency"],["AUDCHF","Australian Dollar / Swiss Franc","FX","Currency"],["AUDJPY","Australian Dollar / Japanese Yen","FX","Currency"],["AUDNZD","Australian Dollar / New Zealand Dollar","FX","Currency"],["CADCHF","Canadian Dollar / Swiss Franc","FX","Currency"],["CADJPY","Canadian Dollar / Japanese Yen","FX","Currency"],["CHFJPY","Swiss Franc / Japanese Yen","FX","Currency"],["EURAUD","Euro / Australian Dollar","FX","Currency"],["EURCAD","Euro / Canadian Dollar","FX","Currency"],["EURCHF","Euro / Swiss Franc","FX","Currency"],["EURGBP","Euro / British Pound","FX","Currency"],["EURNZD","Euro / New Zealand Dollar","FX","Currency"],["GBPAUD","British Pound / Australian Dollar","FX","Currency"],["GBPCAD","British Pound / Canadian Dollar","FX","Currency"],["GBPCHF","British Pound / Swiss Franc","FX","Currency"],["GBPNZD","British Pound / New Zealand Dollar","FX","Currency"],["NZDCAD","New Zealand Dollar / Canadian Dollar","FX","Currency"],["NZDCHF","New Zealand Dollar / Swiss Franc","FX","Currency"],["NZDJPY","New Zealand Dollar / Japanese Yen","FX","Currency"],["USDSGD","U.S. Dollar / Singapore Dollar","FX","Currency"],["USDZAR","U.S. Dollar / South African Rand","FX","Currency"],["USDMXN","U.S. Dollar / Mexican Peso","FX","Currency"],["XAGUSD","Silver / U.S. Dollar","FX","Commodity"],["WTI","WTI Crude Oil","NYM","Commodity"],["UKOIL","Brent Crude Oil","ICE","Commodity"],["NGAS","Natural Gas","NYM","Commodity"],["COPPER","Copper","COMEX","Commodity"],["XAUUSD247","Gold 24/7","OTC","Commodity"],["BTC-USD","Bitcoin USD","CCC","Cryptocurrency"],["ETH-USD","Ethereum USD","CCC","Cryptocurrency"],["SPX","S&P 500","SNP","Index"],["NAS100","Nasdaq 100","NASDAQ","Index"],["US30","Dow Jones 30","DJI","Index"],["GER40","DAX 40","XETRA","Index"],["UK100","FTSE 100","LSE","Index"],["JP225","Nikkei 225","TSE","Index"],["AUS200","Australia 200","ASX","Index"],["HK50","Hong Kong 50","HKEX","Index"],["FRA40","France 40","EURONEXT","Index"],["ESTX50","Euro Stoxx 50","EUREX","Index"],["US2000","Russell 2000","NYSE","Index"],["VIX","CBOE Volatility Index","CBOE","Index"],["SOL-USD","Solana USD","CCC","Cryptocurrency"],["XRP-USD","XRP USD","CCC","Cryptocurrency"],["ADA-USD","Cardano USD","CCC","Cryptocurrency"],["DOGE-USD","Dogecoin USD","CCC","Cryptocurrency"],["LTC-USD","Litecoin USD","CCC","Cryptocurrency"],["BCH-USD","Bitcoin Cash USD","CCC","Cryptocurrency"],["LINK-USD","Chainlink USD","CCC","Cryptocurrency"],["DOT-USD","Polkadot USD","CCC","Cryptocurrency"],["AVAX-USD","Avalanche USD","CCC","Cryptocurrency"],["XLM-USD","Stellar USD","CCC","Cryptocurrency"],["TRX-USD","TRON USD","CCC","Cryptocurrency"],["SHIB-USD","Shiba Inu USD","CCC","Cryptocurrency"],["ATOM-USD","Cosmos USD","CCC","Cryptocurrency"],["AAPL","Apple Inc.","NASDAQ","Equity"],["NVDA","NVIDIA Corporation","NASDAQ","Equity"],["TSLA","Tesla, Inc.","NASDAQ","Equity"]],Sn=Bi.map(([i,t,e,n])=>({symbol:i,name:t,exchange:e,type:n})),_e=new Map(Sn.map(i=>[i.symbol,i])),Oi=["XAUUSD","XAUUSD247","EURUSD","GBPUSD","USDJPY","BTC-USD","SPX","AAPL","NVDA"],ye=Oi.map(i=>_e.get(i)).filter(Boolean),Ui={btcusd:"BTC-USD",btc:"BTC-USD",ethusd:"ETH-USD",eth:"ETH-USD",gold247:"XAUUSD247",gold:"XAUUSD",silver:"XAGUSD",nasdaq:"NAS100",dax:"GER40",dow:"US30",sp500:"SPX",sandp:"SPX"};function Mn(i){return i&&_e.get(String(i).toUpperCase())||null}function kn(i){let t=String(i||"").trim().toLowerCase();if(!t)return ye.map(o=>({...o}));let e=[];Sn.forEach((o,r)=>{let a=o.symbol.toLowerCase(),l=o.name.toLowerCase(),c=0;if(a===t)c=0;else if(a.startsWith(t))c=1;else if(l.startsWith(t))c=2;else if(a.includes(t))c=3;else if(l.includes(t))c=4;else return;e.push({item:o,score:c,order:r})});let n=Ui[t];if(n&&!e.some(o=>o.item.symbol===n)){let o=_e.get(n);o&&e.push({item:o,score:0,order:-1})}return e.sort((o,r)=>o.score-r.score||o.order-r.order),e.slice(0,12).map(o=>({...o.item}))}var Wi=["USD","CAD","EUR","GBP","CHF","JPY","CNY","AUD","NZD"],Hi={USD:"#ff5c5c",CAD:"#ff8a65",EUR:"#5b8dff",GBP:"#ffb74d",CHF:"#ff6b9d",JPY:"#b388ff",CNY:"#ff5252",AUD:"#4dd0e1",NZD:"#64b5f6"},ve=Math.PI/180;function we(i){let t=String(i||"").toLowerCase();return t==="high"?3:t==="medium"?2:t==="low"?1:0}function Vi(i){return String(i).padStart(2,"0")}function st(i){return String(i??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function Ze(i){return new Date(i).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}function Ge(i){let t=Math.round((i-Date.now())/6e4);if(t<=0)return"released";if(t<60)return`in ${t}m`;let e=Math.floor(t/60);return e<24?`in ${e}h ${Vi(t%60)}m`:`in ${Math.floor(e/24)}d ${e%24}h`}function Ln(){let i=document.getElementById("factory-modal");if(!i)return;let t=document.getElementById("open-factory"),e=document.getElementById("close-factory"),n=document.getElementById("factory-globe"),o=document.getElementById("factory-news"),r=document.getElementById("factory-count"),a=document.getElementById("factory-source"),l=document.getElementById("factory-clock"),c=document.getElementById("factory-ticker-track"),u=document.getElementById("factory-globe-tip");if(!n||!o||!c)return;let d=n.getContext("2d");if(!d)return;let h=[],m=null,f=!1,v=0,b=0,y=null,g=1,w=1,x=1,S=[],M=0,k=new Int8Array(0),C={yaw:-.72,pitch:.3,zoom:1,vx:0,vy:0,dragging:!1,lastX:0,lastY:0},T=new Map,P=[[],[],[],[],[]],N=["rgba(68, 118, 172, 0.52)","#93a2b8","#ffb74d","#ff5c5c","#ff2e2e"],L=[1.15,1.3,1.8,2.2,2.5];function D(){let R=n.getBoundingClientRect();g=Math.max(200,Math.floor(R.width)),w=Math.max(200,Math.floor(R.height)),x=Math.min(2,window.devicePixelRatio||1),n.width=Math.floor(g*x),n.height=Math.floor(w*x),d.setTransform(x,0,0,x,0,0)}async function A(){return m||y||(y=(async()=>{try{let R=await fetch("/static/data/globe.json",{cache:"force-cache"}).then(j=>j.json()),F=await fetch("/static/data/globe.bin",{cache:"force-cache"}).then(j=>j.arrayBuffer()),z=Number(R.count)||0,U=new Float32Array(z),Y=new Float32Array(z),G=new Int8Array(z),X=new Float32Array(z),J=new Float32Array(z),it=new Float32Array(z),et=new DataView(F);for(let j=0;j<z;j++){let O=j*9,V=et.getFloat32(O,!0),ot=et.getFloat32(O+4,!0);U[j]=V,Y[j]=ot,G[j]=et.getInt8(O+8);let W=V*ve,q=ot*ve,Z=Math.cos(W);X[j]=Z*Math.sin(q),J[j]=Math.sin(W),it[j]=Z*Math.cos(q)}m={lat:U,lon:Y,ccy:G,count:z,ux:X,uy:J,uz:it},B()}catch{m=null}})()),y}function B(){T.clear();for(let z of h){if(z.lat==null||z.lon==null)continue;let U=T.get(z.currency);(!U||we(z.impact)>we(U.impact))&&T.set(z.currency,z)}let R=m?.count||0;if(k.length!==R?k=new Int8Array(R):k.fill(0),!m)return;let{ccy:F}=m;for(let z=0;z<R;z++){let U=F[z];if(U<0)continue;let Y=T.get(Wi[U]);Y&&(k[z]=Math.max(1,we(Y.impact)))}}function H(R){let F=String(R||"").toLowerCase();return F==="high"?"high":F==="medium"?"medium":"low"}function $(){if(B(),r&&(r.textContent=`${h.length} events`),o.innerHTML="",!h.length){let F=document.createElement("div");F.className="factory-empty",F.textContent="No upcoming events in the feed right now. The globe still shows live country data.",o.appendChild(F);return}let R="";for(let F of h.slice(0,60)){let U=new Date(F.timestamp).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"});if(U!==R){R=U;let O=document.createElement("div");O.className="factory-day",O.textContent=U,o.appendChild(O)}let Y=document.createElement("div");Y.className=`factory-event ${H(F.impact)}`;let G=document.createElement("div");G.className="factory-event-time",G.textContent=Ze(F.timestamp);let X=document.createElement("div");X.className="factory-event-ccy",X.textContent=F.currency||"\u2014";let J=document.createElement("div");J.className="factory-event-body";let it=document.createElement("div");it.className="factory-event-title",it.textContent=F.title;let et=document.createElement("div");et.className="factory-event-meta",et.textContent=`${F.impact||"Event"} \xB7 F ${F.forecast||"\u2014"} \xB7 P ${F.previous||"\u2014"}`;let j=document.createElement("div");j.className="factory-event-countdown",j.dataset.ts=String(F.timestamp),j.textContent=Ge(F.timestamp),J.append(it,et,j),Y.append(G,X,J),o.appendChild(Y)}}function K(){if(c.innerHTML="",!h.length)return;let R=h.slice(0,18),F=document.createDocumentFragment();for(let z=0;z<2;z++)for(let U of R){let Y=document.createElement("span");Y.className="factory-ticker-item";let G=String(U.impact||"").toLowerCase(),X=G==="high"?"hi":G==="medium"?"md":"";Y.innerHTML=`<b>${st(U.currency||"\u2014")}</b><span>${st(Ze(U.timestamp))}</span><span class="${X}">${st(U.impact||"")}</span><span>${st(U.title)}</span><span>F ${st(U.forecast||"\u2014")} \xB7 P ${st(U.previous||"\u2014")}</span>`,F.appendChild(Y)}c.appendChild(F)}function lt(){for(let R of o.querySelectorAll("[data-ts]")){let F=Number(R.dataset.ts);F&&(R.textContent=Ge(F))}}async function ft(){try{let R=await fetch("/api/factory",{cache:"no-store"});if(!R.ok)throw new Error("feed");let F=await R.json();h=(F.events||[]).filter(z=>Number.isFinite(Number(z.timestamp))),b=Date.now(),a&&(a.textContent=`${F.source||"ForexFactory"} \xB7 ${h.length}`),$(),K()}catch{!h.length&&a&&(a.textContent="Feed unavailable \xB7 retrying")}}function mt(R,F,z,U,Y){let G=R*ve,X=F*ve+C.yaw,J=Math.cos(G),it=J*Math.sin(X),et=Math.sin(G),j=J*Math.cos(X),O=et*z-j*U,V=et*U+j*z;return{x:g/2+it*Y,y:w*.5-O*Y,z:V}}function St(R){if(v=0,!f)return;if(R-M<24){v=requestAnimationFrame(St);return}M=R,C.dragging||(C.yaw+=.00115+C.vx,C.pitch+=C.vy,C.vx*=.94,C.vy*=.94,C.pitch=Math.max(-1.15,Math.min(1.15,C.pitch))),d.clearRect(0,0,g,w);let F=Math.min(g,w)*.37*C.zoom,z=g/2,U=w*.5,Y=d.createRadialGradient(z,U,F*.1,z,U,F*1.35);Y.addColorStop(0,"rgba(24, 58, 96, 0.42)"),Y.addColorStop(.65,"rgba(15, 31, 52, 0.25)"),Y.addColorStop(1,"rgba(6, 10, 16, 0)"),d.fillStyle=Y,d.beginPath(),d.arc(z,U,F*1.35,0,Math.PI*2),d.fill(),d.strokeStyle="rgba(66, 126, 180, 0.22)",d.lineWidth=1,d.beginPath(),d.arc(z,U,F,0,Math.PI*2),d.stroke();let G=Math.cos(C.pitch),X=Math.sin(C.pitch);for(let J of P)J.length=0;if(S=[],m){let{ux:J,uy:it,uz:et,count:j}=m,O=Math.cos(C.yaw),V=Math.sin(C.yaw);for(let W=0;W<j;W++){let q=J[W],Z=it[W],nt=et[W],Nt=q*O+nt*V,Gt=nt*O-q*V,di=Z*G-Gt*X;if(Z*X+Gt*G<=.015)continue;let hi=k[W]||0;P[hi].push(z+Nt*F,U-di*F)}for(let W=0;W<P.length;W++){let q=P[W];if(!q.length)continue;d.fillStyle=N[W];let Z=L[W];d.beginPath();for(let nt=0;nt<q.length;nt+=2)d.rect(q[nt],q[nt+1],Z,Z);d.fill()}let ot=1+Math.sin(R/260)*.7;for(let[W,q]of T){if(q.lat==null||q.lon==null)continue;let Z=mt(q.lat,q.lon,G,X,F);if(Z.z<=0)continue;let nt=Hi[W]||"#ff5c5c",Nt=we(q.impact);S.push({x:Z.x,y:Z.y,event:q}),d.strokeStyle=nt,d.globalAlpha=.8,d.lineWidth=1.2,d.beginPath(),d.arc(Z.x,Z.y,(Nt>=3?7:5)*ot,0,Math.PI*2),d.stroke(),d.globalAlpha=1,d.fillStyle=nt,d.beginPath(),d.arc(Z.x,Z.y,Nt>=3?2.6:2,0,Math.PI*2),d.fill(),d.font="9px ui-sans-serif, system-ui, sans-serif",d.textAlign="left",d.textBaseline="middle",d.fillStyle="rgba(210, 220, 238, 0.8)",d.fillText(W,Z.x+8,Z.y)}}v=requestAnimationFrame(St)}function vt(){D(),m||A(),v||(v=requestAnimationFrame(St))}function wt(){v&&cancelAnimationFrame(v),v=0}function Oe(R){if(!u)return;let F=n.getBoundingClientRect(),z=R.clientX-F.left,U=R.clientY-F.top,Y=null,G=16;for(let J of S){let it=Math.hypot(J.x-z,J.y-U);it<G&&(G=it,Y=J)}if(!Y||C.dragging){u.hidden=!0;return}let X=Y.event;u.innerHTML=`<strong>${st(X.currency)}</strong> \xB7 ${st(X.impact)}<br>${st(X.title)}<br>${st(Ze(X.timestamp))} \xB7 ${st(Ge(X.timestamp))} \xB7 F ${st(X.forecast||"\u2014")} / P ${st(X.previous||"\u2014")}`,u.style.left=`${Math.min(z+16,g-270)}px`,u.style.top=`${Math.min(U+14,w-90)}px`,u.hidden=!1}n.addEventListener("pointerdown",R=>{C.dragging=!0,C.lastX=R.clientX,C.lastY=R.clientY,C.vx=0,C.vy=0,n.setPointerCapture?.(R.pointerId)}),n.addEventListener("pointermove",R=>{if(C.dragging){let F=R.clientX-C.lastX,z=R.clientY-C.lastY;C.lastX=R.clientX,C.lastY=R.clientY,C.yaw+=F*.005,C.pitch=Math.max(-1.15,Math.min(1.15,C.pitch+z*.004)),C.vx=F*35e-5,C.vy=z*15e-5,u&&(u.hidden=!0)}else Oe(R)});let ue=()=>{C.dragging=!1,C.vx=Math.max(-.01,Math.min(.01,C.vx))};n.addEventListener("pointerup",ue),n.addEventListener("pointerleave",()=>{ue(),u&&(u.hidden=!0)}),n.addEventListener("wheel",R=>{R.preventDefault(),C.zoom=Math.max(.65,Math.min(2.6,C.zoom*Math.exp(-R.deltaY*.0012)))},{passive:!1});function Tt(){f=!0,i.hidden=!1,document.body.classList.add("factory-open"),vt(),ft(),A(),D(),l&&(l.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`)}function ut(){f=!1,i.hidden=!0,document.body.classList.remove("factory-open"),wt(),u&&(u.hidden=!0)}t?.addEventListener("click",Tt),e?.addEventListener("click",ut),i.addEventListener("mousedown",R=>{R.target===i&&ut()}),window.addEventListener("keydown",R=>{R.key==="Escape"&&f&&ut()}),new ResizeObserver(()=>{f&&(D(),m&&(v||(v=requestAnimationFrame(St))))}).observe(n),setInterval(()=>{f&&(l&&(l.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`),lt(),Date.now()-b>6e4&&ft())},1e3),window.addEventListener("resize",()=>{f&&D()})}var p=i=>document.getElementById(i),Wn="pyview.snapshot.v1",Yi=new Set(["candles","hollow","bars","line","area","heikin"]),ji=new Set(["summary","indicators","objects","watchlist","alerts","settings"]),Ke="XAUUSD",En="Gold / U.S. Dollar",Xi={candles:"Candles",hollow:"Hollow candles",bars:"OHLC bars",line:"Line",area:"Area",heikin:"Heikin Ashi"},qi=40,_i=3e5,Zi=400,Gi=120,Ki=new Set(["trendline","hline","rect","fib","measure","longpos","shortpos","frvp"]),Ji=new Set(["longpos","shortpos"]),Qi=/^[A-Za-z0-9.^=\-]{1,24}\|[A-Za-z0-9*]{1,6}$/,to=["6mo","1mo","3mo","1y","5d","1d","2y","5y","ytd","max"],eo={"1d":"1D","5d":"5D","1mo":"1M","3mo":"3M","6mo":"6M",ytd:"YTD","1y":"1Y","2y":"2Y","5y":"5Y",max:"All"},no=[{id:"1m",label:"1m",ranges:["1d","5d"]},{id:"5m",label:"5m",ranges:["1d","5d","1mo","3mo"]},{id:"15m",label:"15m",ranges:["1d","5d","1mo","3mo"]},{id:"30m",label:"30m",ranges:["1d","5d","1mo","3mo"]},{id:"1h",label:"1h",ranges:["1d","5d","1mo","3mo"]},{id:"1d",label:"1D",ranges:["1d","5d","1mo","3mo","6mo","ytd","1y","2y","5y","max"]},{id:"1wk",label:"1W",ranges:["3mo","6mo","ytd","1y","2y","5y","max"]},{id:"1mo",label:"1M",ranges:["1y","2y","5y","max"]}],Hn="Data service unreachable \u2014 the built-in symbol list still works.";function io(){return{defaultSymbol:Ke,defaultInterval:"1d",defaultRange:"6mo",intervals:no.map(i=>({id:i.id,label:i.label,ranges:i.ranges.map(t=>({id:t,label:eo[t]||t}))})),popular:ye}}var Ut=/^[A-Za-z0-9.^=\-]{1,24}$/,ln=new Set(["1m","5m","15m","30m","1h"]),oo=150,so=["XAUUSD","EURUSD","GBPUSD","USDJPY","BTC-USD"],Rt="builtin:volume",Se={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#089981",downColor:"#f23645",upBorderColor:"#089981",downBorderColor:"#f23645",upWickColor:"#089981",downWickColor:"#f23645",borderVisible:!0,wickVisible:!0,lineColor:"#2962ff",live:!1,chartShift:10,panelWidth:360},An=260,ro=720,Vn=i=>{let t=Math.max(An,(typeof window>"u"?1280:window.innerWidth)-420),e=Math.min(ro,t);return Math.min(Math.max(Math.round(Number(i)||360),An),e)},Yn=i=>Math.min(Math.max(Math.round(Number(i)||0),0),60),E=new me(p("chart"),p("chart-overlay")),s={meta:null,symbol:Ke,name:En,interval:"1d",range:"6mo",candles:[],dataMeta:null,active:[],customs:[],results:[],errors:new Map,expanded:new Set,tab:"watchlist",instrument:{symbol:Ke,name:En,exchange:"FX",type:"Commodity"},settings:{...Se},watchlist:[...so],quotes:new Map,drawings:{},views:{},viewRestoredKey:null,alerts:[],overview:null,lastSummary:null,undoStack:[],redoStack:[],applyingHistory:!1,replay:null,token:0,liveTimer:null,liveInFlight:!1,livePrice:null,livePrevClose:null,liveBarTime:null,spot:null,spotStream:null,lastRefreshAt:0,quoteTimer:null,clockTimer:null,serverSaveTimer:null,statusText:"Connecting\u2026",renderStats:null,searchResults:[],searchIndex:-1,searchTimer:null,searchToken:0,metaOffline:!1,metaRetry:null,chartDrawingKey:null,editingId:null,legacyShowVolume:!1},Jt=new Map,Dn=new Map,Pe=()=>typeof crypto<"u"&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;function ct(i){return String(i).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function _(i,t=E.precision){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"\u2014"}function ke(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function ao(i){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:5,maximumFractionDigits:5}):"\u2014"}function re(i){let t={time:[],open:[],high:[],low:[],close:[],volume:[]};for(let[e,n,o,r,a,l]of i)t.time.push(e),t.open.push(n),t.high.push(o),t.low.push(r),t.close.push(a),t.volume.push(l);return t}function rt(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}function bt(){return s.meta?.intervals.find(i=>i.id===s.interval)?.label||s.interval}function ae(){return s.meta?.intervals.find(i=>i.id===s.interval)?.ranges.find(i=>i.id===s.range)?.label||s.range}var ee=i=>!!i&&Ji.has(i.type);function Ht(){return`${s.symbol}|${s.interval}`}function cn(){return`${s.symbol}|*`}function Je(i){let t=s.drawings[i];return Array.isArray(t)?t:[]}function Re(){let i=[],t=new Set;for(let[e,n]of Object.entries(s.drawings)){if(!Array.isArray(n)||e.split("|")[0]!==s.symbol)continue;let o=e===Ht();for(let r of n){if(!r||t.has(r.id))continue;let a=ee(r);!a&&!o||a&&!o&&!Number.isFinite(r.p1?.time)||(t.add(r.id),i.push(r))}}return i}function jn(){E.setDrawings(Re())}function lo(){let i=cn(),t=Je(i).slice(),e=new Set(t.map(o=>o.id)),n=!1;for(let o of Object.keys(s.drawings)){if(o===i||o.split("|")[0]!==s.symbol)continue;let r=Array.isArray(s.drawings[o])?s.drawings[o]:[],a=r.filter(ee).filter(c=>Number.isFinite(c.p1?.time));if(!a.length)continue;for(let c of a)e.has(c.id)||(e.add(c.id),t.push(c));let l=r.filter(c=>!a.includes(c));l.length?s.drawings[o]=l:delete s.drawings[o],n=!0}n&&(s.drawings[i]=t,jn(),un())}var Tn=0;function Xn(i=!1){let t=performance.now();if(!i&&t-Tn<200)return;Tn=t;let e=s.renderStats?` \xB7 draw ${s.renderStats.ms.toFixed(1)} ms`:"";p("status").textContent=`${s.statusText}${e}`}function yt(i){s.statusText=i,Xn(!0)}function At(i,t=!1){let e=p("chart-message");e.hidden=!1,e.textContent=i,e.classList.toggle("error",!!t)}function ie(){let i=p("chart-message");i.hidden=!0,i.textContent="",i.classList.remove("error")}function Nn(i){i?At("Loading chart\u2026"):p("chart-message").textContent==="Loading chart\u2026"&&ie()}async function Dt(i,{timeout:t=2e4}={}){let e=typeof AbortController=="function"?new AbortController:null,n=e?setTimeout(()=>e.abort(),t):null;try{let o=await fetch(i,e?{signal:e.signal}:void 0),r=null;try{r=await o.json()}catch{r=null}if(!o.ok)throw new Error(r?.error||`Request failed (${o.status})`);return r}catch(o){throw o&&o.name==="AbortError"?new Error("Request timed out"):o}finally{n&&clearTimeout(n)}}function co(i,t,e){let n=new Blob([i],{type:e}),o=URL.createObjectURL(n),r=document.createElement("a");r.href=o,r.download=t,document.body.appendChild(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(o),1e3)}function uo(i){try{let t=localStorage.getItem(i);return t?JSON.parse(t):null}catch{return null}}var It=i=>typeof i=="string"&&/^#[0-9a-f]{6}$/i.test(i);function ho(){let i=uo(Wn);return i&&typeof i=="object"?i:null}var Pt=i=>{let t=Number(i);return Number.isFinite(t)?t:null};function In(i){if(!i||typeof i!="object")return null;let t=Pt(i.index),e=Pt(i.price);if(t===null||e===null||Math.abs(t)>1e6||Math.abs(e)>1e12)return null;let n=Pt(i.time),o={index:t,price:e};return n!==null&&Math.abs(n)<1e15&&(o.time=n),o}function po(i){if(!i||typeof i!="object"||!Ki.has(i.type))return null;let t=In(i.p1);if(!t)return null;let e=i.p2?In(i.p2):null,o={id:typeof i.id=="string"&&i.id.length<=80?i.id:`drawing-${Pe()}`,type:i.type,p1:t};if(e&&(o.p2=e),i.levels&&typeof i.levels=="object"){let r=Pt(i.levels.entry),a=Pt(i.levels.stop),l=Pt(i.levels.target);r!==null&&a!==null&&l!==null&&(o.levels={entry:r,stop:a,target:l})}if(i.settings&&typeof i.settings=="object"){let r={};for(let a of["accountSize","riskPercent","lotSize","leverage","qtyPrecision","rows","valueArea"]){let l=Pt(i.settings[a]);l!==null&&(r[a]=l)}typeof i.settings.showLevels=="boolean"&&(r.showLevels=i.settings.showLevels),Object.keys(r).length&&(o.settings=r)}return o}function fo(i){let t={};if(!i||typeof i!="object"||Array.isArray(i))return t;let e=0;for(let[n,o]of Object.entries(i)){if(!Qi.test(n)||!Array.isArray(o))continue;if(e+=1,e>Gi)break;let r=[],a=new Set;for(let l of o){if(r.length>=Zi)break;let c=po(l);!c||a.has(c.id)||(a.add(c.id),r.push(c))}r.length&&(t[n]=r)}return t}function mo(i){if(!i||typeof i!="object")return!1;if(typeof i.symbol=="string"&&Ut.test(i.symbol)&&(s.symbol=i.symbol.toUpperCase()),typeof i.name=="string"&&i.name&&(s.name=i.name),i.instrument&&typeof i.instrument=="object"&&(s.instrument={symbol:s.symbol,name:i.instrument.name||s.name,exchange:i.instrument.exchange||"",type:i.instrument.type||""}),s.meta?.intervals.some(e=>e.id===i.interval)&&(s.interval=i.interval),s.meta?.intervals.find(e=>e.id===s.interval)?.ranges.some(e=>e.id===i.range)&&(s.range=i.range),i.settings&&typeof i.settings=="object"){s.settings={...Se,...i.settings},Yi.has(s.settings.chartType)||(s.settings.chartType="candles");for(let r of["background","gridColor","upColor","downColor","upBorderColor","downBorderColor","upWickColor","downWickColor","lineColor"])It(s.settings[r])||(s.settings[r]=Se[r]);let e=i.settings;Object.prototype.hasOwnProperty.call(e,"upBorderColor")||(s.settings.upBorderColor=s.settings.upColor),Object.prototype.hasOwnProperty.call(e,"downBorderColor")||(s.settings.downBorderColor=s.settings.downColor),Object.prototype.hasOwnProperty.call(e,"upWickColor")||(s.settings.upWickColor=s.settings.upBorderColor),Object.prototype.hasOwnProperty.call(e,"downWickColor")||(s.settings.downWickColor=s.settings.downBorderColor);let n=s.settings.downColor.replace("#","");((.2126*parseInt(n.slice(0,2),16)+.7152*parseInt(n.slice(2,4),16)+.0722*parseInt(n.slice(4,6),16))/255<.12||s.settings.downColor===s.settings.upColor)&&(s.settings.downColor=Se.downColor);for(let r of["logScale","showGrid","live","borderVisible","wickVisible"])s.settings[r]=!!s.settings[r];s.settings.chartShift=Yn(s.settings.chartShift),s.settings.panelWidth=Vn(i.settings.panelWidth),Object.prototype.hasOwnProperty.call(i.settings,"showVolume")&&(s.legacyShowVolume=!!i.settings.showVolume,delete s.settings.showVolume)}Array.isArray(i.active)&&(s.active=i.active.filter(e=>e&&e.id&&typeof e.code=="string"&&(e.pane==="overlay"||e.pane==="separate")).map(e=>({...e,hidden:!!e.hidden,inputs:e.inputs&&typeof e.inputs=="object"?e.inputs:{},styles:e.styles&&typeof e.styles=="object"?e.styles:{}})));for(let e of s.active){let n=Et.find(o=>o.id===(e.sourceId||e.id));n&&(e.id=n.id,e.sourceId=n.id,e.name=n.name,e.pane=n.pane,e.code=n.code,e.allowEmpty=n.allowEmpty)}if(s.legacyShowVolume&&!s.active.some(e=>e.id===Rt)&&s.active.unshift(To()),s.legacyShowVolume=!1,ji.has(i.tab)&&(s.tab=i.tab),Array.isArray(i.watchlist)&&(s.watchlist=i.watchlist.filter(e=>typeof e=="string"&&Ut.test(e)).slice(0,15)),Array.isArray(i.alerts)&&(s.alerts=i.alerts.filter(e=>e&&Ut.test(String(e.symbol||""))).map(e=>({id:e.id||Pe(),symbol:String(e.symbol).toUpperCase(),price:Number(e.price)||0,direction:e.direction==="below"?"below":"above",triggered:!!e.triggered,createdAt:Number(e.createdAt)||Date.now()})).slice(0,30)),Array.isArray(i.customs)&&(s.customs=i.customs.filter(e=>e&&e.id&&typeof e.code=="string")),i.drawings&&typeof i.drawings=="object"&&!Array.isArray(i.drawings)&&(s.drawings=fo(i.drawings)),i.views&&typeof i.views=="object"&&!Array.isArray(i.views)){s.views={};for(let[e,n]of Object.entries(i.views)){if(!n||typeof n!="object")continue;let o=Number(n.offset),r=Number(n.count);if(!Number.isFinite(o)||!Number.isFinite(r)||r<1)continue;let a=n.manualScale;s.views[e]={offset:o,count:r,manualScale:a&&Number.isFinite(Number(a.min))&&Number.isFinite(Number(a.max))?{min:Number(a.min),max:Number(a.max)}:null}}}return!0}function go(){return{savedAt:Date.now(),symbol:s.symbol,name:s.name,instrument:s.instrument,interval:s.interval,range:s.range,settings:s.settings,active:s.active,tab:s.tab,watchlist:s.watchlist,alerts:s.alerts,customs:s.customs,drawings:s.drawings,views:s.views}}function Ft(){let i=go();try{localStorage.setItem(Wn,JSON.stringify(i))}catch{}clearTimeout(s.serverSaveTimer),s.serverSaveTimer=setTimeout(()=>{fetch("/api/workspace",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)}).catch(()=>{})},500)}var tt=Ft,qn=Ft,Pn=null,Qe="",tn=!1;function bo(){if(tn||!E.count)return;let i=E.getViewState(),t=JSON.stringify(i);t!==Qe&&(Qe=t,s.views[Ht()]=i,clearTimeout(Pn),Pn=setTimeout(()=>Ft(),700))}var un=Ft,en=Ft;async function yo(){let i=ho(),t=null;try{t=await Dt("/api/workspace")}catch{t=null}let e=t&&Object.keys(t).length&&Number(t.savedAt)||0,n=i&&Number(i.savedAt)||0,o=i&&n>e?i:e?t:i;return o&&mo(o),o&&o===i&&n>e&&Ft(),!!o}function vo(){return ln.has(s.interval)?15e3:6e4}function Fe(){p("tv-symbol").textContent=s.symbol,p("tv-symbol-sub").textContent=s.name||s.instrument?.name||""}function Rn(i,{preserveView:t=!1,fromCache:e=!1}={}){s.candles=i.candles,s.dataMeta=i,s.livePrice=null,s.livePrevClose=null,s.spot=null,s.liveBarTime=i.candles.length?i.candles[i.candles.length-1][0]:null;let n=Ht();tn=!0;let o=`${s.symbol}|${s.interval}`;s.chartDrawingKey!==o&&E.setDrawings([]),E.setData(i.candles,{...i,intervalLabel:bt(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:t}),s.views[n]&&s.viewRestoredKey!==n&&(E.setViewState(s.views[n]),s.viewRestoredKey=n),tn=!1,Qe=JSON.stringify(E.getViewState()),s.chartDrawingKey=o,E.setDrawings(Re()),lo(),at(),qt(),_t(),Zt(),Ct(),_n();let r=i.cached||e?"cache":`${Math.round(Number(i.fetchMs)||0)} ms`;yt(`${i.candles.length} bars \xB7 ${bt()} \xB7 ${ae()} \xB7 ${r}`),wo()}async function zt({silent:i=!1,preserveView:t=!1,force:e=!1}={}){s.replay&&Vt(!1);let n=++s.token,o=`${s.symbol}|${s.interval}|${s.range}`,r=Jt.get(o),a=r&&Date.now()-r.at<vo();if(!e&&r){if(ie(),Rn(r.data,{preserveView:t,fromCache:!0}),a)return}else i||Nn(!0);ie();try{let l=new URLSearchParams({symbol:s.symbol,interval:s.interval,range:s.range}),c=await Dt(`/api/history?${l}`);if(n!==s.token)return;Jt.set(o,{data:c,at:Date.now()}),Jt.size>qi&&Jt.delete(Jt.keys().next().value),Rn(c,{preserveView:t||!!r})}catch(l){if(n!==s.token)return;r?yt("Refresh failed \xB7 showing cached chart"):(s.candles=[],s.dataMeta=null,E.setData([],{}),at(),qt(),_t(),Zt(),Ct(),At(l.message,!0),yt("Unable to load data"))}finally{n===s.token&&Nn(!1)}}async function wo(i=!1){let t=s.symbol,e=Dn.get(t);if(!i&&e&&Date.now()-e.at<_i){s.overview=e.data,Ct();return}try{let n=await Dt(`/api/overview?symbol=${encodeURIComponent(t)}`);if(s.symbol!==t)return;Dn.set(t,{data:n,at:Date.now()}),s.overview=n,n.name&&(!s.instrument?.name||s.instrument.name===s.symbol)&&(s.name=n.name),s.instrument&&(s.instrument={symbol:t,name:n.name||s.instrument.name||s.name,exchange:n.exchange||s.instrument.exchange||"",type:n.type||s.instrument.type||""}),Fe(),Ct()}catch{}}function qt(){let i=p("quote-price"),t=p("quote-change"),e=p("quote-name");if(Fe(),!s.candles.length){i.textContent="\u2014",t.textContent="",t.className="quote-change",e.textContent=s.name||s.symbol;return}let n=s.candles[s.candles.length-1],o=s.candles[s.candles.length-2]||n,r=Number.isFinite(s.livePrice)?s.livePrice:n[4],a=Number.isFinite(s.livePrevClose)?s.livePrevClose:o[4],l=r-a,c=a?l/a*100:0,u=l>=0?"+":"";i.textContent=_(r),t.textContent=`${u}${_(l)} (${u}${c.toFixed(2)}%)`,t.className=`quote-change ${l>=0?"up":"down"}`,e.textContent=[s.name||s.symbol,s.spot?.feed||s.instrument?.exchange,s.instrument?.type].filter(Boolean).join(" \xB7 ")}function xo(){let i=String(s.spot?.marketState||"").toLowerCase();if(i==="open")return{open:!0,label:"Market open \xB7 live spot"};if(i==="closed")return{open:!1,label:"Market closed \xB7 last spot"};let t=String(s.instrument?.type||"").toLowerCase(),e=new Date;if(t.includes("crypto"))return{open:!0,label:"Market open \xB7 24/7"};if(t.includes("stock")||t.includes("equity")||t.includes("etf")||t.includes("index"))try{let a=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:!1}).formatToParts(e),l=h=>a.find(m=>m.type===h)?.value||"",c=l("weekday"),u=Number(l("hour"))*60+Number(l("minute")),d=!["Sat","Sun"].includes(c)&&u>=570&&u<960;return{open:d,label:d?"Market open":"Market closed"}}catch{return{open:!1,label:"Market hours in ET"}}let n=e.getUTCDay(),o=e.getUTCHours(),r=!(n===6||n===5&&o>=22||n===0&&o<22);return{open:r,label:r?"Market open":"Market closed"}}function Co(){if(!s.candles.length)return{};let i=c=>c>1e12?c:c*1e3,t=s.candles.map(c=>[i(c[0]),c[4]]),e=t[t.length-1][1],n=t[t.length-1][0],o=864e5,r=c=>{let u=null;for(let[d,h]of t)if(d<=c)u=h;else break;return u},a=c=>{let u=r(c);return u?(e/u-1)*100:null},l=new Date(n).getUTCFullYear();return{"1W":a(n-7*o),"1M":a(n-30*o),"3M":a(n-91*o),"6M":a(n-182*o),YTD:a(Date.UTC(l,0,1)),"1Y":a(n-365*o)}}function So(i){return Number.isFinite(i)?`${i>=0?"+":""}${i.toFixed(2)}%`:"\u2014"}function Ct(){if(!p("detail-symbol"))return;let i=s.instrument||{},t=s.symbol;p("detail-symbol").textContent=t,p("detail-name").textContent=s.name||i.name||t,p("detail-type").textContent=i.type||"Instrument",p("detail-avatar").textContent=t.replace(/[^A-Z0-9]/g,"").slice(0,3)||t.slice(0,3);let e=xo(),n=p("detail-badge");n.textContent=e.label,n.classList.toggle("open",e.open);let o=s.candles[s.candles.length-1],r=s.candles[s.candles.length-2],a=s.overview?.symbol===t?s.overview:null,l=[];o&&(l.push(["Open",_(o[1])]),l.push(["High",_(o[2])]),l.push(["Low",_(o[3])]),l.push(["Prev close",Number.isFinite(s.livePrevClose)?_(s.livePrevClose):a?_(a.previousClose):r?_(r[4]):"\u2014"]),l.push(["Volume",ke(o[5])])),a&&(l.push(["52 wk high",_(a.high52)]),l.push(["52 wk low",_(a.low52)]),l.push(["Avg vol 30D",ke(a.avgVolume30)])),p("detail-stats").innerHTML=l.map(([h,m])=>`<div class="tv-stat"><span>${ct(h)}</span><span>${ct(m)}</span></div>`).join("");let c=a?.performance||Co(),u=["1W","1M","3M","6M","YTD","1Y"];p("detail-performance").innerHTML=u.map(h=>[h,c[h]]).map(([h,m])=>`<div class="tv-perf-item ${Number.isFinite(m)?m>=0?"up":"down":""}"><b>${ct(h)}</b><span>${So(m)}</span></div>`).join("");let d=s.lastSummary;if(d){let h=d.bias||"neutral";p("detail-technicals").innerHTML=`
      <div class="tv-signal-note">${d.buys} buy \xB7 ${d.sells} sell \xB7 ${d.neutrals} neutral</div>
      <span class="tv-tech-chip ${h}">${ct(d.label)}</span>
      <button class="tv-tech-link" type="button" data-tech-tab="summary">More</button>`}else p("detail-technicals").innerHTML='<span class="tv-tech-empty">Load data to run technicals.</span>'}function Fn(){let i=s.dataMeta?.timezone||"UTC",t="\u2014";try{let e=new Intl.DateTimeFormat("en-GB",{timeZone:i,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:!1}).formatToParts(new Date),n=o=>e.find(r=>r.type===o)?.value||"";t=`${n("hour")}:${n("minute")}:${n("second")}`}catch{t=new Date().toISOString().slice(11,19)}p("tv-clock").textContent=t,p("tv-tz").textContent=i.split("/").pop().replace(/_/g," ")}function le(){let i=p("alert-list");if(i){if(i.innerHTML="",!s.alerts.length){let t=document.createElement("li");t.className="empty",t.textContent="No alerts yet. Create one with the Alert button.",i.appendChild(t);return}for(let t of s.alerts){let e=document.createElement("li");e.className=`alert-row${t.triggered?" triggered":""}`;let n=document.createElement("div");n.className="alert-row-main";let o=document.createElement("strong");o.textContent=`${t.symbol} ${t.direction==="above"?"\u2265":"\u2264"} ${_(t.price)}`;let r=document.createElement("span");r.textContent=t.triggered?"Triggered":"Watching for a cross while this page is open",n.append(o,r);let a=document.createElement("span");a.className=`alert-state${t.triggered?" on":""}`,a.textContent=t.triggered?"Done":"Live";let l=document.createElement("button");l.type="button",l.className="icon-btn",l.title="Delete alert",l.textContent="\xD7",l.addEventListener("click",()=>{s.alerts=s.alerts.filter(c=>c.id!==t.id),tt(),le()}),e.append(n,a,l),i.appendChild(e)}}}function zn(){let i=p("alert-modal");i.hidden=!1,p("alert-symbol").textContent=s.symbol;let t=s.candles[s.candles.length-1];p("alert-price").value=t?Number(t[4].toFixed(E.precision)):"",p("alert-price").focus(),p("alert-price").select()}function Le(){p("alert-modal").hidden=!0}function Mo(){let i=Number(p("alert-price").value);if(!Number.isFinite(i)||i<=0){p("alert-price").focus();return}s.alerts.unshift({id:Pe(),symbol:s.symbol,price:i,direction:p("alert-direction").value==="below"?"below":"above",triggered:!1,createdAt:Date.now()}),s.alerts=s.alerts.slice(0,30),tt(),Le(),le(),ce("alerts");try{"Notification"in window&&Notification.permission==="default"&&Notification.requestPermission()}catch{}}function _n(){let i=s.candles[s.candles.length-1];if(!i)return;let t=i[4],e=null;for(let o of s.alerts){if(o.symbol!==s.symbol||o.triggered)continue;(o.direction==="above"?t>=o.price:t<=o.price)&&(o.triggered=!0,e=e||o)}if(!e)return;tt(),le();let n=`Alert: ${e.symbol} ${e.direction==="above"?"crossed above":"crossed below"} ${_(e.price)}`;At(n),setTimeout(()=>{p("chart-message").textContent===n&&ie()},6e3);try{"Notification"in window&&Notification.permission==="granted"&&new Notification("PyView alert",{body:n})}catch{}}function Ot(){let i=s.replay;i&&(s.candles=i.full.slice(0,i.index+1),E.setData(s.candles,{...i.meta,intervalLabel:bt(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(Re()),at(),qt(),_t(),Zt(),Ct(),p("replay-label").textContent=`Replay ${i.index+1}/${i.full.length}`,p("replay-play").textContent=i.playing?"\u23F8":"\u25B6",yt(`Replay \xB7 ${bt()} \xB7 ${i.index+1}/${i.full.length} bars`))}function ko(){if(s.candles.length<30){At("Load more bars before starting a replay.");return}s.replay={full:s.candles.slice(),meta:s.dataMeta,index:Math.max(20,Math.floor(s.candles.length*.55)),playing:!1,timer:null},p("replay-bar").hidden=!1,Ot()}function Vt(i=!0){let t=s.replay;t&&(clearInterval(t.timer),s.replay=null,p("replay-bar").hidden=!0,p("replay-btn").classList.remove("active"),i&&(s.candles=t.full,s.dataMeta=t.meta,E.setData(t.full,{...t.meta,intervalLabel:bt(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(Re()),at(),qt(),_t(),Zt(),Ct(),yt(`${t.full.length} bars \xB7 ${bt()} \xB7 ${ae()}`)))}function Lo(){let i=s.replay;if(i){if(i.playing){clearInterval(i.timer),i.playing=!1,Ot();return}i.index>=i.full.length-1||(i.playing=!0,i.timer=setInterval(()=>{s.replay&&(i.index<i.full.length-1?(i.index+=1,Ot()):(clearInterval(i.timer),i.playing=!1,Ot()))},650),Ot())}}function Eo(){let i=s.replay;!i||i.index>=i.full.length-1||(i.index+=1,Ot())}function dn(){p("undo-btn").disabled=!s.undoStack.length,p("redo-btn").disabled=!s.redoStack.length}function Zn(i,t){s.applyingHistory=!0,Array.isArray(t)&&t.length?s.drawings[i]=t:delete s.drawings[i],s.applyingHistory=!1,(i===Ht()||i===cn())&&jn(),un(),dn()}function Gn(){let i=s.undoStack.pop();i&&(s.redoStack.push({key:i.key,list:s.drawings[i.key]||[]}),Zn(i.key,i.list))}function nn(){let i=s.redoStack.pop();i&&(s.undoStack.push({key:i.key,list:s.drawings[i.key]||[]}),Zn(i.key,i.list))}function hn(){let i=p("interval-buttons");i.innerHTML="";for(let t of s.meta?.intervals||[]){let e=document.createElement("button");e.type="button",e.className=`seg${t.id===s.interval?" active":""}`,e.textContent=t.label,e.addEventListener("click",()=>Ao(t.id)),i.appendChild(e)}p("interval-label").textContent=bt(),ze()}function ze(){p("charttype-label").textContent=Xi[s.settings.chartType]||"Candles";for(let i of document.querySelectorAll("#charttype-menu [data-charttype]"))i.classList.toggle("active",i.dataset.charttype===s.settings.chartType)}function $e(){let i=s.meta?.intervals.find(e=>e.id===s.interval),t=p("range-buttons");t.innerHTML="";for(let e of i?.ranges||[]){let n=document.createElement("button");n.type="button",n.className=`seg${e.id===s.range?" active":""}`,n.textContent=e.label,n.addEventListener("click",()=>Do(e.id)),t.appendChild(n)}}function Kn(i){for(let t of to)if(i.ranges.some(e=>e.id===t))return t;return i.ranges[i.ranges.length-1]?.id}function Ao(i){if(p("interval-menu").hidden=!0,s.interval===i)return;let t=s.meta?.intervals.find(e=>e.id===i);t&&(s.replay&&Vt(!1),s.interval=i,t.ranges.some(e=>e.id===s.range)||(s.range=Kn(t)),hn(),$e(),tt(),Be(),zt())}function Do(i){s.range!==i&&(s.replay&&Vt(!1),s.range=i,$e(),tt(),zt())}function To(){let i=Et.find(t=>t.id===Rt);return{id:Rt,sourceId:Rt,name:i?.name||"Volume",pane:i?.pane||"separate",code:i?.code||"",allowEmpty:!0,inputs:{},hidden:!1}}function at(){s.errors=new Map,s.results=[];let i=s.active.find(n=>n.id===Rt);if(E.setVolumeVisible(!!(i&&!i.hidden)),!s.candles.length){E.setIndicators([]),oe(),pt();return}let t=re(s.candles),e=[];for(let n of s.active){if(n.id===Rt)continue;let o=Et.find(a=>a.id===(n.sourceId||n.id)),r=Kt({...n,allowEmpty:n.allowEmpty??o?.allowEmpty},t,n.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(r.id=n.id,Po(r,n.styles),s.results.push(r),!r.ok){s.errors.set(n.id,r.error);continue}n.hidden||e.push(r)}E.setIndicators(e),oe(),pt()}function No(i){s.active.some(t=>t.id===i.id)||(s.active.push({id:i.id,sourceId:i.sourceId||i.id,name:i.name,pane:i.pane,code:i.code,allowEmpty:i.allowEmpty,inputs:{},hidden:!1}),tt(),at(),jt(),ce("indicators"))}function pn(i){s.active=s.active.filter(t=>t.id!==i),s.expanded.delete(i),Yt===i&&te(),tt(),at(),jt()}function Jn(i){let t=s.active.find(e=>e.id===i);t&&(t.hidden=!t.hidden,tt(),at())}function ne(i,t,e,n="number"){let o=s.active.find(r=>r.id===i);o&&(o.inputs=o.inputs||{},n==="bool"?o.inputs[t]=!!e:n==="string"?o.inputs[t]=String(e):e===""||!Number.isFinite(Number(e))?delete o.inputs[t]:o.inputs[t]=Number(e),tt(),at())}var Yt=null;function Io(i){let t=s.results.find(o=>o.id===i);if(t?.ok&&t.inputs?.length)return t.inputs;let e=s.active.find(o=>o.id===i);if(!e||!s.candles.length)return[];let n=Kt({...e,allowEmpty:!0},re(s.candles),e.inputs||{},{meta:s.dataMeta||{},precision:E.precision});return n.ok?n.inputs:[]}function Ee(){let i=p("indicator-modal-body");i.innerHTML="";let t=s.active.find(a=>a.id===Yt);if(!t)return;p("indicator-modal-title").textContent=t.name;let e=Io(t.id),n=s.results.find(a=>a.id===t.id);if(!e.length){let a=document.createElement("p");a.className="panel-note",a.textContent="This indicator has no editable inputs.",i.appendChild(a)}let o=document.createElement("div");o.className="indicator-modal-grid";for(let a of e){let l=document.createElement("label");l.className="indicator-modal-field";let c=document.createElement("span");c.textContent=a.label;let u=t.inputs?.[a.label];if(a.type==="bool"){let d=document.createElement("input");d.type="checkbox",d.checked=!!(u??a.default),d.addEventListener("change",()=>{ne(t.id,a.label,d.checked,"bool"),Ee()}),l.classList.add("switch-row"),l.append(c,d)}else{let d=document.createElement("input");d.type=a.type==="string"?"text":"number",d.type==="number"&&(d.step="any"),d.value=u??a.default??"";let h=()=>{ne(t.id,a.label,d.value,a.type),Ee()};d.addEventListener("change",h),d.addEventListener("keydown",m=>{m.key==="Enter"&&h()}),l.append(c,d)}o.appendChild(l)}e.length&&i.appendChild(o),Ro(i,t,n);let r=document.createElement("p");r.className="panel-note",r.textContent="Changes apply to the chart immediately and are saved with the workspace.",i.appendChild(r)}function Qn(i){return i?.styles&&typeof i.styles=="object"?i.styles:{}}function Po(i,t){if(!i?.ok||!t)return i;for(let n of i.plots||[]){let o=t[n.title];if(!o||typeof o!="object")continue;n.type==="histogram"?(It(o.colorUp)&&(n.colorUp=o.colorUp),It(o.colorDown)&&(n.colorDown=o.colorDown)):It(o.color)&&(n.color=o.color);let r=Number(o.width);Number.isFinite(r)&&(n.width=Math.min(Math.max(r,.5),8))}let e=t["*"];if(e&&typeof e=="object"){let n=It(e.color)?e.color:null,o=Number(e.width),r=Number.isFinite(o)?Math.min(Math.max(o,.5),8):null;for(let a of i.boxes||[])n&&(a.color=n,a.border&&(a.border=n)),r!=null&&(a.borderWidth=r);for(let a of i.lines||[])n&&(a.color=n),r!=null&&(a.width=r);for(let a of i.levels||[])n&&(a.color=n)}return i}function $n(i,t,e,n){let o=s.active.find(l=>l.id===i);if(!o)return;let r={...Qn(o)},a={...r[t]||{}};if(e==="width"){let l=Number(n);if(!Number.isFinite(l))return;a.width=Math.min(Math.max(l,.5),8)}else if(It(n))a[e]=n;else return;r[t]=a,o.styles=r,tt(),at(),Ee()}function Ro(i,t,e){if(!e?.ok)return;let n=Array.isArray(e.plots)?e.plots:[],o=Array.isArray(e.boxes)?e.boxes:[],r=Array.isArray(e.lines)?e.lines:[],a=Array.isArray(e.levels)?e.levels:[];if(!n.length&&!o.length&&!r.length&&!a.length)return;let l=document.createElement("div");l.className="indicator-style-head",l.textContent=n.length?"Plots":"Lines & boxes",i.appendChild(l);let c=document.createElement("div");c.className="indicator-modal-grid";let u=Qn(t),d=(f,v)=>{let b=document.createElement("label");b.className="indicator-modal-field";let y=document.createElement("span");y.textContent=f,b.append(y,v),c.appendChild(b)},h=(f,v,b,y)=>{let g=document.createElement("input");g.type="color",g.value=It(y)?y:"#4c9aff",g.addEventListener("change",()=>$n(t.id,f,b,g.value)),d(v,g)},m=(f,v,b)=>{let y=document.createElement("input");y.type="number",y.step="0.1",y.min="0.5",y.max="8",y.value=String(b),y.addEventListener("change",()=>$n(t.id,f,"width",y.value)),d(v,y)};for(let f of n){let v=u[f.title]||{};if(f.type==="histogram"){h(f.title,`${f.title} up`,"colorUp",v.colorUp||f.colorUp),h(f.title,`${f.title} down`,"colorDown",v.colorDown||f.colorDown);continue}h(f.title,f.title,"color",v.color||f.color),m(f.title,`${f.title} width`,v.width??f.width??1.5)}if(!n.length){let f=u["*"]||{},v=o[0]||a[0]||r[0]||{};h("*","Color","color",f.color||v.color),m("*","Line width",f.width??r[0]?.width??o[0]?.borderWidth??1)}i.appendChild(c)}function on(i){let t=s.active.find(e=>e.id===i);t&&(Yt=i,p("indicator-modal-visible").checked=!t.hidden,Ee(),p("indicator-modal").hidden=!1)}function te(){Yt=null,p("indicator-modal").hidden=!0}var xt=null,Fo=[{key:"entry",label:"Entry price"},{key:"target",label:"Profit level"},{key:"stop",label:"Stop level"}],zo=[{key:"accountSize",label:"Account size",digits:2},{key:"riskPercent",label:"Risk %",digits:2},{key:"lotSize",label:"Lot size",digits:4},{key:"leverage",label:"Leverage",digits:2},{key:"qtyPrecision",label:"QTY precision",digits:0}];function ti(i){return i?i.type==="longpos"?"Long position":i.type==="shortpos"?"Short position":i.type==="frvp"?"Fixed range volume profile":i.type==="hline"?"Horizontal line":i.type==="trendline"?"Trend line":i.type==="rect"?"Rectangle":i.type==="fib"?"Fib retracement":i.type==="measure"?"Measure":"Drawing":"Object"}function ei(){let i=p("drawing-modal-body"),t=xt?E.getDrawing(xt):null;if(i.innerHTML="",!t)return;p("drawing-modal-title").textContent=ti(t);let e=t.type==="longpos"||t.type==="shortpos",n=e?E.positionLevels(t):null,o=e?E.positionSettings(t):null,r=t.settings||{},a=document.createElement("div");a.className="indicator-modal-grid";let l=b=>{E.updateDrawing(t.id,b),ei()},c=(b,y,g="indicator-modal-field")=>{let w=document.createElement("label");w.className=g;let x=document.createElement("span");x.textContent=b,w.append(x,y),a.appendChild(w)},u=(b,y,g,w)=>{let x=document.createElement("input");x.type="number",x.step=g,x.value=y,x.addEventListener("change",()=>w(x.value)),x.addEventListener("keydown",S=>{S.key==="Enter"&&w(x.value)}),c(b,x)},d=(b,y,g)=>{let w=document.createElement("input");w.type="text",w.value=y,w.addEventListener("change",()=>g(w.value)),w.addEventListener("keydown",x=>{x.key==="Enter"&&g(w.value)}),c(b,w)},h=(b,y,g)=>{let w=document.createElement("input");w.type="checkbox",w.checked=y,w.addEventListener("change",()=>g(w.checked)),c(b,w,"indicator-modal-field switch-row")},m=(b,y,g,w)=>{let x=document.createElement("select");for(let[S,M]of g){let k=document.createElement("option");k.value=S,k.textContent=M,x.appendChild(k)}x.value=y,x.addEventListener("change",()=>w(x.value)),c(b,x)},f=(b,y,g)=>{let w=document.createElement("input");w.type="color",w.value=y,w.addEventListener("change",()=>g(w.value)),c(b,w,"indicator-modal-field color-field")};if(e&&n&&o){let b=Number.isFinite(E.precision)?E.precision:5;for(let g of Fo){let w=n[g.key];u(g.label,Number.isFinite(w)?w.toFixed(b):"","any",x=>l({levels:{[g.key]:Number(x)}}))}for(let g of zo)u(g.label,String(o[g.key]??""),String(1/10**g.digits),w=>l({settings:{[g.key]:Number(w)}}));f("Profit color",r.profitColor||s.settings.upColor,g=>l({settings:{profitColor:g}})),f("Loss color",r.lossColor||s.settings.downColor,g=>l({settings:{lossColor:g}})),f("Entry line color",r.entryColor||"#dfe4ee",g=>l({settings:{entryColor:g}})),u("Line width",String(r.lineWidth??1),"0.1",g=>l({settings:{lineWidth:Math.max(.5,Math.min(8,Number(g)||1))}})),h("Show labels",r.showLabels!==!1,g=>l({settings:{showLabels:g}}));let y=E.positionMetrics(t);if(y){let g=document.createElement("p");g.className="panel-note",g.textContent=`Qty ${y.qty.toFixed(y.settings.qtyPrecision)} \xB7 risk/reward 1:${y.rr.toFixed(2)} \xB7 target ${y.pnlAt(y.levels.target)>=0?"+":""}${y.pnlAt(y.levels.target).toFixed(2)}`,i.appendChild(a),i.appendChild(g);return}}if(t.type==="frvp"){let b=E.frvpSettings(t);u("Rows",String(b.rows),"1",w=>l({settings:{rows:Math.max(4,Math.min(200,Number(w)||24))}})),u("Value area %",String(b.valueArea),"1",w=>l({settings:{valueArea:Math.max(10,Math.min(95,Number(w)||70))}})),m("Placement",b.placement==="left"?"left":"right",[["right","Right"],["left","Left"]],w=>l({settings:{placement:w}})),u("Width %",String(b.width),"1",w=>l({settings:{width:Math.max(5,Math.min(100,Number(w)||100))}})),h("Show POC",b.showPoc!==!1,w=>l({settings:{showPoc:w}})),h("Show value area",b.showValueArea!==!1,w=>l({settings:{showValueArea:w}})),h("Show level labels",b.showLabels!==!1,w=>l({settings:{showLabels:w}})),h("Show traded volume",b.showValues===!0,w=>l({settings:{showValues:w}})),f("Profile color",b.profileColor,w=>l({settings:{profileColor:w}})),f("POC color",b.pocColor,w=>l({settings:{pocColor:w}})),f("Value area color",b.vaColor,w=>l({settings:{vaColor:w}})),i.appendChild(a);let y=E.volumeProfile(t);if(y){let w=document.createElement("p");w.className="panel-note",w.textContent=`POC ${y.pocPrice.toFixed(E.precision)} \xB7 VAH ${y.vah.toFixed(E.precision)} \xB7 VAL ${y.val.toFixed(E.precision)} \xB7 ${Math.round(y.total).toLocaleString("en-US")} traded`,i.appendChild(w)}let g=document.createElement("p");g.className="panel-note",g.textContent="Drag the left or right edge on the chart to change the profiled range; drag the body to move it.",i.appendChild(g);return}if(!e){f("Color",r.color||"#f0b90b",g=>l({settings:{color:g}})),u("Line width",String(r.lineWidth??1.4),"0.1",g=>l({settings:{lineWidth:Math.max(.5,Math.min(8,Number(g)||1.4))}})),m("Line style",r.lineStyle||"solid",[["solid","Solid"],["dashed","Dashed"],["dotted","Dotted"]],g=>l({settings:{lineStyle:g}}));let b=Number.isFinite(E.precision)?E.precision:5,y=t.p1||{};if(u("Start price",Number.isFinite(y.price)?y.price.toFixed(b):"","any",g=>l({points:{p1:{price:Number(g)}}})),u("Start bar index",String(Math.round(Number(y.index)||0)),"1",g=>l({points:{p1:{index:Number(g)}}})),t.p2){let g=t.p2;u("End price",Number.isFinite(g.price)?g.price.toFixed(b):"","any",w=>l({points:{p2:{price:Number(w)}}})),u("End bar index",String(Math.round(Number(g.index)||0)),"1",w=>l({points:{p2:{index:Number(w)}}}))}}t.type==="fib"&&(d("Levels (0\u20131, comma separated)",E.fibLevels(t).join(", "),b=>{let y=String(b).split(/[,\s]+/).map(Number).filter(g=>Number.isFinite(g)&&g>=0&&g<=1);l({settings:{levels:y.length?y:null}})}),h("Show level prices",r.showLabels!==!1,b=>l({settings:{showLabels:b}}))),i.appendChild(a);let v=document.createElement("p");v.className="panel-note",v.textContent=e?"Drag the entry, target and stop lines on the chart, or type exact prices here.":"Drag an endpoint handle to stretch the drawing, drag its body to move it, or type exact prices and bar indexes here.",i.appendChild(v)}function Ae(i){let t=E.getDrawing(i);t&&(xt=i,p("drawing-modal-lock").checked=!!t.locked,ei(),p("drawing-modal").hidden=!1)}function xe(){xt=null,p("drawing-modal").hidden=!0}function oe(){let i=p("active-list"),t=s.active.filter(e=>e.hidden).length;if(p("active-count").textContent=`${s.active.length}${t?` (${t} hidden)`:""}`,i.innerHTML="",!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators yet. Add one from the library.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(b=>b.id===e.id),o=s.errors.get(e.id),r=s.expanded.has(e.id),a=document.createElement("li");a.className=`active-item${o?" error":""}`;let l=document.createElement("div");l.className="active-row";let c=document.createElement("div");c.className="list-main";let u=document.createElement("span");u.className="list-name",u.textContent=e.name;let d=document.createElement("span");d.className="list-meta",o?(d.textContent=o,d.style.color="#ff8f8c"):d.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}`,c.append(u,d),c.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),oe()});let h=document.createElement("div");h.className="active-controls";let m=document.createElement("button");m.type="button",m.className=`icon-btn tiny${e.hidden?"":" active"}`,m.title=e.hidden?"Show indicator":"Hide indicator",m.textContent=e.hidden?"\u25CB":"\u25C9",m.addEventListener("click",()=>Jn(e.id));let f=document.createElement("button");f.type="button",f.className=`icon-btn tiny${r?" active":""}`,f.title="Indicator settings",f.textContent=r?"\u25BE":"\u25B8",f.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),oe()});let v=document.createElement("button");if(v.type="button",v.className="icon-btn tiny",v.title="Remove indicator",v.textContent="\xD7",v.addEventListener("click",()=>pn(e.id)),h.append(m,f,v),l.append(c,h),a.appendChild(l),r){let b=document.createElement("div");b.className="active-settings";let y=n?.ok?n.inputs:[];if(y.length)for(let g of y){let w=document.createElement("label");w.className="indicator-input";let x=document.createElement("span");x.textContent=g.label;let S=e.inputs?.[g.label];if(g.type==="bool"){let M=document.createElement("input");M.type="checkbox",M.checked=!!(S??g.default),M.addEventListener("change",()=>ne(e.id,g.label,M.checked,"bool")),x.prepend(M),w.appendChild(x)}else if(g.type==="string"){let M=document.createElement("input");M.type="text",M.value=S??g.default??"",M.addEventListener("change",()=>ne(e.id,g.label,M.value,"string")),w.append(x,M)}else{let M=document.createElement("input");M.type="number",M.step="any",M.value=S??g.default??"",M.addEventListener("change",()=>ne(e.id,g.label,M.value)),w.append(x,M)}b.appendChild(w)}else{let g=document.createElement("div");g.className="active-empty-settings",g.textContent="This script has no editable inputs.",b.appendChild(g)}a.appendChild(b)}i.appendChild(a)}}function pt(){$o(),Bo()}function Wt(i,t,e){let n=document.createElement("button");return n.type="button",n.className="icon-btn tiny",n.title=t,n.textContent=i,n.addEventListener("click",e),n}function $o(){let i=p("objects-indicator-list");if(!i)return;i.innerHTML="";let t=p("objects-indicator-count");if(t&&(t.textContent=String(s.active.length)),!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators on the chart.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(d=>d.id===e.id),o=n?.ok&&n.plots?.length||0,r=document.createElement("li");r.className="list-item object-row";let a=document.createElement("div");a.className="list-main";let l=document.createElement("span");l.className="list-name",l.textContent=e.name;let c=document.createElement("span");c.className="list-meta",c.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}${o?` \xB7 ${o} plot${o===1?"":"s"}`:""}`,a.append(l,c),a.addEventListener("click",()=>on(e.id));let u=document.createElement("div");u.className="list-actions",u.append(Wt(e.hidden?"\u25CB":"\u25C9","Show or hide indicator",()=>Jn(e.id)),Wt("\u22EF","Indicator settings",()=>on(e.id)),Wt("\xD7","Remove indicator",()=>pn(e.id))),r.append(a,u),i.appendChild(r)}}function Bo(){let i=p("objects-drawing-list");if(!i)return;i.innerHTML="";let t=E.getDrawings(),e=p("objects-drawing-count");if(e&&(e.textContent=String(t.length)),!t.length){let n=document.createElement("li");n.className="empty",n.textContent="No drawings on this chart.",i.appendChild(n);return}for(let n of t){let o=document.createElement("li");o.className=`list-item object-row${n.locked?" locked":""}`;let r=document.createElement("div");r.className="list-main";let a=document.createElement("span");a.className="list-name",a.textContent=ti(n);let l=document.createElement("span");l.className="list-meta",l.textContent=n.locked?"Locked \xB7 open to edit properties":"Tap to edit",r.append(a,l),r.addEventListener("click",()=>{E.selectDrawing(n.id),Ae(n.id)});let c=document.createElement("div");c.className="list-actions",c.append(Wt(n.locked?"\u{1F512}":"\u{1F513}",n.locked?"Unlock drawing":"Lock drawing",()=>{E.setDrawingLocked(n.id,!n.locked),pt()}),Wt("\u29C9","Duplicate drawing",()=>{let u=E.duplicateDrawing(n.id);u&&Ae(u),pt()}),Wt("\xD7","Remove drawing",()=>{E.removeDrawing(n.id),pt()})),o.append(r,c),i.appendChild(o)}}function Oo(){return[...Et.map(i=>({...i,custom:!1})),...s.customs.map(i=>({...i,custom:!0}))]}function jt(){let i=p("library-list");i.innerHTML="";for(let t of Oo()){let e=s.active.some(u=>u.id===t.id),n=document.createElement("li");n.className="list-item";let o=document.createElement("div");o.className="list-main";let r=document.createElement("span");r.className="list-name",r.textContent=t.name;let a=document.createElement("span");a.className="list-meta",a.textContent=`${t.custom?"Custom script":"Built-in"} \xB7 ${t.pane==="separate"?"separate pane":"on price"}`,o.append(r,a);let l=document.createElement("div");if(l.className="list-actions",t.custom){let u=document.createElement("button");u.type="button",u.className="btn small ghost",u.textContent="Edit",u.addEventListener("click",()=>ii(t)),l.appendChild(u);let d=document.createElement("button");d.type="button",d.className="icon-btn",d.title="Delete script",d.textContent="\xD7",d.addEventListener("click",()=>Uo(t)),l.appendChild(d)}let c=document.createElement("button");c.type="button",c.className="btn small",c.textContent=e?"Added":"Add",c.disabled=e,c.addEventListener("click",()=>No(t)),l.appendChild(c),n.append(o,l),i.appendChild(n)}}function Uo(i){let t=s.active.some(e=>e.id===i.id);t&&!window.confirm(`"${i.name}" is on the chart. Remove it everywhere?`)||(s.customs=s.customs.filter(e=>e.id!==i.id),qn(),t&&(s.active=s.active.filter(e=>e.id!==i.id),tt(),at()),s.editingId===i.id&&oi(),jt())}function se(){let i=p("indicator-code").value;p("code-highlight").innerHTML=Wo(i)||" ";let t=i.split(`
`).length,e=[];for(let n=1;n<=t;n++)e.push(n);p("line-numbers").textContent=e.join(`
`),ni()}function ni(){let i=p("indicator-code"),t=p("code-highlight");t.scrollTop=i.scrollTop,t.scrollLeft=i.scrollLeft,p("line-numbers").scrollTop=i.scrollTop}var Bn=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|true|false|null|new|throw|typeof|of|in|break|continue)\b)|(\b(?:candles|ta|input|plot|area|histogram|levels|hline|indicator|marker)\b)|(\b(?:sma|ema|wma|rma|rsi|stdev|bbands|macd|atr|adx|obv|highest|lowest|donchian|supertrend|vwap|stochastic|roc|change|crossover|crossunder|add|subtract|multiply|scale|last)\b)/g;function Wo(i){let t="",e=0;Bn.lastIndex=0;let n;for(;n=Bn.exec(i);){t+=ct(i.slice(e,n.index));let o=n[1]?"tok-com":n[2]?"tok-str":n[3]?"tok-num":n[4]?"tok-kw":n[5]?"tok-api":"tok-fn";t+=`<span class="${o}">${ct(n[0])}</span>`,e=n.index+n[0].length}return t+=ct(i.slice(e)),t}function ii(i=null){s.editingId=i?.id??null,p("editor").classList.add("open"),p("editor-title").textContent=i?"Edit script":"New script",p("indicator-name").value=i?.name??"My indicator",p("indicator-pane").value=i?.pane==="separate"?"separate":"overlay",p("indicator-code").value=i?.code??qe,p("editor-error").hidden=!0,se(),p("editor").scrollIntoView({block:"nearest"})}function oi(){s.editingId=null,p("editor").classList.remove("open"),p("editor-error").hidden=!0}function Ho(){return{id:s.editingId||`custom:${Pe()}`,name:(p("indicator-name").value||"Untitled indicator").trim(),pane:p("indicator-pane").value==="separate"?"separate":"overlay",code:p("indicator-code").value,inputs:{}}}function On(i){let t=p("editor-error");t.hidden=!1,t.textContent=i}function sn(i){if(!s.candles.length){On("Load chart data before running an indicator.");return}let t=Ho(),e=Kt(t,re(s.candles),t.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(!e.ok){On(e.error);return}if(p("editor-error").hidden=!0,i){let r=s.customs.find(l=>l.id===t.id),a={id:t.id,name:t.name,pane:t.pane,code:t.code};r?Object.assign(r,a):s.customs.push(a),s.editingId=t.id,qn(),jt()}else s.editingId||(s.editingId=t.id);let n=s.active.findIndex(r=>r.id===t.id),o={id:t.id,sourceId:t.id,name:t.name,pane:t.pane,code:t.code,inputs:s.active[n]?.inputs||{},hidden:s.active[n]?.hidden||!1};n>=0?s.active[n]=o:s.active.push(o),tt(),at(),jt(),yt(`Applied "${t.name}"`)}function Vo(i){let t=p("indicator-code"),e=t.selectionStart,n=t.selectionEnd,o=t.value.slice(0,e),r=t.value.slice(n),a=o&&!o.endsWith(`
`)?`
`:"";t.value=`${o}${a}${i}${r}`;let l=e+a.length+i.length;t.selectionStart=t.selectionEnd=l,t.focus(),se()}var Yo={input:`const length = input.number('Length', 14)
`,plot:`plot(ta.sma(candles.close, 20), { title: 'SMA 20', color: '#f2c14e', width: 2 })
`,histogram:`histogram(ta.macd(candles.close).histogram, { title: 'Histogram' })
`,levels:`levels([30, 70])
`,marker:`marker(candles.close.length - 1, { text: 'signal', color: '#26a69a', position: 'below' })
`},jo={currency:"FOREX",forex:"FOREX",commodity:"COMMODITIES",futures:"COMMODITIES",index:"INDICES",cryptocurrency:"CRYPTO",crypto:"CRYPTO",equity:"STOCKS",etf:"STOCKS"},Xo=["FOREX","COMMODITIES","INDICES","CRYPTO","STOCKS","OTHER"];function qo(i){return jo[String(i.type||"").toLowerCase()]||"OTHER"}function De(){let i=p("search-overlay");i.hidden=!1;let t=p("symbol-input");t.value="",t.focus(),rn()}function Te(){p("search-overlay").hidden=!0,Jo()}function _o(){let i=p("symbol-input"),t=p("search-results");i.addEventListener("input",()=>{clearTimeout(s.searchTimer);let e=i.value.trim();if(!e){rn();return}s.searchTimer=setTimeout(()=>Go(e),160)}),i.addEventListener("focus",()=>{i.value.trim()||rn()}),i.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(e.preventDefault(),!s.searchResults.length)return;let n=e.key==="ArrowDown"?1:-1;s.searchIndex=(s.searchIndex+n+s.searchResults.length)%s.searchResults.length,Ko()}else if(e.key==="Enter"){if(e.preventDefault(),!i.value.trim()&&s.searchIndex<0)return;let n=Zo();n?Ne(n):Qo()}else e.key==="Escape"&&Te()}),p("search-overlay").addEventListener("mousedown",e=>{e.target===p("search-overlay")&&Te()}),t.addEventListener("mousedown",e=>{let n=e.target.closest(".search-item");if(!n)return;e.preventDefault();let o=s.searchResults[Number(n.dataset.index)];o&&Ne(o)})}function Zo(){if(s.searchIndex>=0)return s.searchResults[s.searchIndex];let i=p("symbol-input").value.trim().toUpperCase();return i&&s.searchResults.find(e=>{let n=String(e.symbol||"").toUpperCase();return n===i||n===`${i}=X`||n.replace(/=X$/,"")===i})||s.searchResults[0]}function rn(){s.searchToken+=1,s.searchResults=ye.map(i=>({...i})),s.searchIndex=-1,an(s.searchResults,"Popular symbols")}async function Go(i){let t=kn(i),e=++s.searchToken;s.searchResults=t,s.searchIndex=-1,an(t,`No matches for \u201C${i}\u201D`);try{let n=await Dt(`/api/search?q=${encodeURIComponent(i)}`);if(e!==s.searchToken||p("symbol-input").value.trim()!==i)return;let o=[...t],r=new Set(t.map(a=>a.symbol));for(let a of n.results||[])!a||!a.symbol||r.has(String(a.symbol).toUpperCase())||(r.add(String(a.symbol).toUpperCase()),o.push(a));s.searchResults=o,s.searchIndex=-1,an(o,`No matches for \u201C${i}\u201D`)}catch{}}function an(i,t){let e=p("search-results");if(e.innerHTML="",!i.length){let a=document.createElement("div");a.className="search-empty",a.textContent=t,e.appendChild(a),e.hidden=!1;return}let n=new Map;i.forEach((a,l)=>{let c=qo(a);n.has(c)||n.set(c,[]),n.get(c).push({result:a,index:l})});let o=p("symbol-input").value.trim(),r=Xo.filter(a=>n.has(a));if(o){let a=l=>Math.min(...n.get(l).map(c=>c.index));r.sort((l,c)=>a(l)-a(c))}for(let a of r){let l=n.get(a),c=document.createElement("div");c.className="search-group",c.textContent=a,e.appendChild(c);for(let{result:u,index:d}of l){let h=document.createElement("div");h.className="search-item",h.dataset.index=String(d);let m=document.createElement("span");m.className="search-symbol",m.textContent=u.symbol,String(u.symbol).toUpperCase()===s.symbol&&(m.textContent=`${u.symbol} \u2713`);let f=document.createElement("span");f.className="search-name",f.textContent=u.name||"";let v=document.createElement("span");if(v.className="search-exchange",v.textContent=u.exchange||"",u.type){let b=document.createElement("span");b.className="search-type",b.textContent=u.type,v.appendChild(b)}h.append(m,f,v),e.appendChild(h)}}e.hidden=!1,e.scrollTop=0}function Ko(){[...document.querySelectorAll(".search-item")].forEach((t,e)=>{t.classList.toggle("active",e===s.searchIndex),e===s.searchIndex&&t.scrollIntoView({block:"nearest"})})}function Jo(){p("search-results").hidden=!0,s.searchResults=[],s.searchIndex=-1}function Qo(){let i=p("symbol-input").value.trim().toUpperCase();if(!Ut.test(i)){At("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.",!0);return}Ne({symbol:i,name:i})}function Ne(i){if(!i||!i.symbol)return;let t=String(i.symbol).toUpperCase();if(!Ut.test(t)){At("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.",!0);return}s.replay&&Vt(!1),s.symbol=t,s.name=i.name||s.symbol,s.instrument={symbol:s.symbol,name:s.name,exchange:i.exchange||"",type:i.type||""},s.overview=null,s.spot=null,p("symbol-input").value=s.symbol,Te(),Fe(),tt(),Be(),zt()}function ce(i){s.tab=i;for(let t of document.querySelectorAll(".tab"))t.classList.toggle("active",t.dataset.tab===i);for(let t of document.querySelectorAll(".tab-pane"))t.classList.toggle("active",t.dataset.pane===i);i==="watchlist"&&(Xt(),Ie()),i==="summary"&&_t(),i==="alerts"&&le(),i==="objects"&&pt(),tt()}function ts(){if(!s.candles.length)return null;let i=re(s.candles),t=i.close,e=rt(t),n=rt(We(t,14)),o=He(t,12,26,9),r=rt(o.line),a=rt(o.signal),l=je(i.high,i.low,t,14,3,3),c=rt(l.k),u=rt(Bt(t,20)),d=rt(kt(t,20)),h=rt(kt(t,50)),m=rt(kt(t,200)),f=Xe(i.high,i.low,t,14),v=rt(f.adx),b=rt(f.plusDI),y=rt(f.minusDI),g=rt(ge(i.high,i.low,t,14)),w=[],x=($,K,lt)=>w.push({label:$,value:K,signal:lt}),S=$=>$==null||e==null?"neutral":e>$?"buy":"sell";x("RSI (14)",n==null?"\u2014":n.toFixed(2),n==null?"neutral":n<30?"buy":n>70?"sell":"neutral"),x("Stochastic %K",c==null?"\u2014":c.toFixed(2),c==null?"neutral":c<20?"buy":c>80?"sell":"neutral"),x("MACD",r==null?"\u2014":r.toFixed(3),r==null||a==null?"neutral":r>a?"buy":"sell"),x("EMA (20)",u==null?"\u2014":_(u),S(u)),x("SMA (20)",d==null?"\u2014":_(d),S(d)),x("SMA (50)",h==null?"\u2014":_(h),S(h)),x("SMA (200)",m==null?"\u2014":_(m),S(m)),x("ADX (14)",v==null?"\u2014":v.toFixed(2),v==null||b==null||y==null?"neutral":v>=25?b>y?"buy":"sell":"neutral");let M=w.filter($=>$.signal==="buy").length,k=w.filter($=>$.signal==="sell").length,C=w.length-M-k,T=M-k,P="Neutral",N="neutral";T>=4?(P="Strong buy",N="buy"):T>=2?(P="Buy",N="buy"):T<=-4?(P="Strong sell",N="sell"):T<=-2&&(P="Sell",N="sell");let L=-1/0,D=1/0,A=0;for(let $=0;$<s.candles.length;$++)L=Math.max(L,s.candles[$][2]),D=Math.min(D,s.candles[$][3]),A+=s.candles[$][5]||0;let B=s.candles[0][4],H=B?(e-B)/B*100:0;return{rows:w,buys:M,sells:k,neutrals:C,score:T,label:P,bias:N,stats:{"Period change":`${H>=0?"+":""}${H.toFixed(2)}%`,"Period high":_(L),"Period low":_(D),"Average volume":ke(A/Math.max(1,s.candles.length)),"ATR (14)":g==null?"\u2014":`${_(g)} (${(g/e*100).toFixed(2)}%)`,Bars:String(s.candles.length),Timezone:s.dataMeta?.timezone||"\u2014",Interval:`${bt()} \xB7 ${ae()}`}}}function _t(){let i=ts();s.lastSummary=i;let t=p("summary-rows"),e=p("stats-grid"),n=document.querySelector(".gauge");if(!i){p("summary-score").textContent="\u2014",p("summary-signal").textContent="Waiting for data\u2026",p("summary-detail").textContent="Load a symbol to run the analysis.",n.className="gauge",t.innerHTML="",e.innerHTML="";return}p("summary-score").textContent=i.score>0?`+${i.score}`:String(i.score),p("summary-signal").textContent=i.label,p("summary-detail").textContent=`${i.buys} buy \xB7 ${i.sells} sell \xB7 ${i.neutrals} neutral`,n.className=`gauge ${i.bias}`,t.innerHTML=i.rows.map(o=>`<div class="summary-row">
        <span>${ct(o.label)}</span>
        <span class="val">${ct(o.value)}</span>
        <span class="signal-chip ${o.signal}">${o.signal}</span>
      </div>`).join(""),e.innerHTML=Object.entries(i.stats).map(([o,r])=>`<div class="stat"><dt>${ct(o)}</dt><dd>${ct(r)}</dd></div>`).join("")}function Zt(){let i=p("data-body"),t=p("data-count");if(!i||!t)return;if(!s.candles.length){i.innerHTML="",t.textContent="0",p("data-note").textContent="No bars loaded.";return}let e=ln.has(s.interval),n=s.candles.slice(-oo).reverse(),o=n.map(([r,a,l,c,u,d])=>{let h=E.formatCached(e?"full":"dayYear",r);return`<tr>
        <td>${ct(h)}</td>
        <td>${_(a)}</td>
        <td>${_(l)}</td>
        <td>${_(c)}</td>
        <td class="${u>=a?"up-text":"down-text"}">${_(u)}</td>
        <td>${ke(d)}</td>
      </tr>`}).join("");i.innerHTML=o,t.textContent=String(s.candles.length),p("data-note").textContent=`Latest ${n.length} of ${s.candles.length} bars \xB7 ${s.dataMeta?.timezone||""}`}function es(){if(!s.candles.length)return;let i=["time_utc,open,high,low,close,volume"];for(let[t,e,n,o,r,a]of s.candles)i.push(`${new Date(t).toISOString()},${e},${n},${o},${r},${a}`);co(i.join(`
`),`${s.symbol}-${s.interval}.csv`,"text/csv;charset=utf-8")}var Qt=null;function Xt(){let i=p("watchlist-list");if(i.innerHTML="",!s.watchlist.length){let t=document.createElement("li");t.className="empty",t.textContent="Add symbols to follow their quotes.",i.appendChild(t);return}for(let t of s.watchlist){let e=s.quotes.get(t),n=document.createElement("li");n.className="list-item watchlist-row",n.title=`Load ${t}`,n.draggable=!0,n.addEventListener("dragstart",h=>{Qt=t,n.classList.add("dragging"),h.dataTransfer?.setData("text/plain",t),h.dataTransfer&&(h.dataTransfer.effectAllowed="move")}),n.addEventListener("dragend",()=>{Qt=null,n.classList.remove("dragging");for(let h of i.querySelectorAll(".drop-before, .drop-after"))h.classList.remove("drop-before","drop-after")}),n.addEventListener("dragover",h=>{if(!Qt||Qt===t)return;h.preventDefault(),h.dataTransfer&&(h.dataTransfer.dropEffect="move");let m=n.getBoundingClientRect(),f=h.clientY>m.top+m.height/2;n.classList.toggle("drop-after",f),n.classList.toggle("drop-before",!f)}),n.addEventListener("dragleave",()=>n.classList.remove("drop-before","drop-after")),n.addEventListener("drop",h=>{h.preventDefault(),n.classList.remove("drop-before","drop-after");let m=Qt;if(!m||m===t)return;let f=n.getBoundingClientRect(),v=h.clientY>f.top+f.height/2,b=s.watchlist.filter(g=>g!==m),y=b.indexOf(t);b.splice(v?y+1:y,0,m),s.watchlist=b,en(),Xt()});let o=document.createElement("div");o.className="list-main";let r=document.createElement("div");r.className="watch-head";let a=document.createElement("span");a.className="watch-symbol",a.textContent=t,r.appendChild(a);let l=document.createElement("span");l.className="list-meta",l.textContent=t===s.symbol?"On chart":"",o.append(r,l);let c=document.createElement("span");c.className="watch-price",c.textContent=e?ao(e.price):"\u2014";let u=document.createElement("span");u.className=`watch-change ${e?e.change>=0?"up":"down":""}`,u.textContent=e?`${e.change>=0?"+":""}${e.changePct.toFixed(2)}%`:"";let d=document.createElement("button");d.type="button",d.className="icon-btn tiny",d.title="Remove from watchlist",d.textContent="\xD7",d.addEventListener("click",h=>{h.stopPropagation(),s.watchlist=s.watchlist.filter(m=>m!==t),en(),Xt()}),e||(o.title="Quote pending"),n.append(o,c,u,d),n.addEventListener("click",()=>{Ne(Mn(t)||{symbol:t,name:t})}),i.appendChild(n)}}async function Ie(){let i=s.watchlist.slice(0,15);if(i.length)try{let t=await Dt(`/api/quotes?symbols=${encodeURIComponent(i.join(","))}`);for(let e of t.results||[])s.quotes.set(e.symbol,e);Xt()}catch{}}function ns(){let i=p("watchlist-input"),t=i.value.trim().toUpperCase();Ut.test(t)&&(s.watchlist.includes(t)||(s.watchlist.push(t),en()),i.value="",Xt(),Ie())}function si(){return{chartType:s.settings.chartType,logScale:s.settings.logScale,showGrid:s.settings.showGrid,background:s.settings.background,gridColor:s.settings.gridColor,upColor:s.settings.upColor,downColor:s.settings.downColor,upBorderColor:s.settings.upBorderColor,downBorderColor:s.settings.downBorderColor,upWickColor:s.settings.upWickColor,downWickColor:s.settings.downWickColor,borderVisible:s.settings.borderVisible,wickVisible:s.settings.wickVisible,lineColor:s.settings.lineColor}}function ri(){p("set-chart-type").value=s.settings.chartType,p("set-background").value=s.settings.background,p("set-grid-color").value=s.settings.gridColor,p("set-up-color").value=s.settings.upColor,p("set-down-color").value=s.settings.downColor,p("set-up-border-color").value=s.settings.upBorderColor,p("set-down-border-color").value=s.settings.downBorderColor,p("set-up-wick-color").value=s.settings.upWickColor,p("set-down-wick-color").value=s.settings.downWickColor,p("set-border-visible").checked=s.settings.borderVisible,p("set-wick-visible").checked=s.settings.wickVisible,p("set-line-color").value=s.settings.lineColor,p("set-grid").checked=s.settings.showGrid,p("set-log").checked=s.settings.logScale,p("set-live").checked=s.settings.live,p("set-chart-shift").value=String(s.settings.chartShift),p("live-toggle").classList.toggle("on",s.settings.live)}function Q(i,t){s.settings[i]=t,E.setOptions(si()),i==="chartShift"&&E.setChartShift(t),i==="live"&&Be(),ri(),ze(),tt()}function is(i){if(!Array.isArray(i)||!i.length)return!1;let t=s.candles,e=!1;for(let n of i){if(!Array.isArray(n)||n.length<5)continue;let o=t.length-1;if(o>=0&&n[0]===t[o][0])t[o]=n,e=!0;else if(o<0||n[0]>t[o][0])t.push(n),e=!0;else for(let r=Math.max(0,o-24);r<=o;r++)if(t[r][0]===n[0]){t[r]=n,e=!0;break}}return e}function ai(){s.spotStream&&(s.spotStream.close(),s.spotStream=null)}function os(i){if(String(i.marketState||"").toLowerCase()==="closed"||i.stale)return"spot \xB7 market closed";let e=Number(i.ageMs);return!Number.isFinite(e)||e<1500?"spot \xB7 live":`spot \xB7 ${(e/1e3).toFixed(1)}s`}function li(i){yt(`${s.candles.length} bars \xB7 ${bt()} \xB7 ${ae()} \xB7 ${os(i)}`);let t=p("status");t.title=[i.feed,i.source,i.bid?`bid ${i.bid}`:"",i.ask?`ask ${i.ask}`:""].filter(Boolean).join(" \xB7 ")}function ci(i,t){let e=s.candles[s.candles.length-1];if(!e)return;let n=Number(t);Number.isFinite(n)&&n<e[0]||(e[4]=i,e[2]=Math.max(e[2],i),e[3]=Math.min(e[3],i))}function ss(i){if(!i||s.replay||String(i.symbol).toUpperCase()!==s.symbol)return;let t=Number(i.price);if(!Number.isFinite(t))return;s.spot=i,s.livePrice=t,ci(t,i.timestamp);let e=Number(i.previousClose);if(Number.isFinite(e)){let n=e!==s.livePrevClose;s.livePrevClose=e,n&&Ct()}E.updateSpot(t,Number(i.timestamp)||null),qt(),li(i),_n()}function rs(){if(ai(),!s.settings.live||s.replay||typeof EventSource>"u")return;let i=s.symbol,t=new EventSource(`/api/stream?symbol=${encodeURIComponent(i)}`);s.spotStream=t,t.onmessage=e=>{if(s.spotStream===t)try{ss(JSON.parse(e.data))}catch{}},t.addEventListener("unsupported",()=>{t.close(),s.spotStream===t&&(s.spotStream=null)})}function as(i){if(!i||String(i.symbol).toUpperCase()!==s.symbol)return;let t=i.liveInterval===s.interval?i.bars||[]:[],e=is(t),n=Number(i.price),o=s.spot&&i.spot&&Number(s.spot.timestamp)>Number(i.spot.timestamp);if(E.updateLive(t,Number.isFinite(n)&&!o?n:null),Number.isFinite(n)&&!o){s.livePrice=n,i.spot&&(s.spot=i.spot);let a=Number(i.previousClose)||null,l=a!==s.livePrevClose;s.livePrevClose=a,qt(),l&&Ct()}s.spot&&Number.isFinite(s.livePrice)&&(ci(s.livePrice,s.spot.timestamp),E.updateSpot(s.livePrice,Number(s.spot.timestamp)||null));let r=s.candles.length?s.candles[s.candles.length-1][0]:null;if(e&&r!==s.liveBarTime&&(s.liveBarTime=r,at(),Zt()),i.spot)li(i.spot);else{let a=Number(i.ageMs)||0;yt(`${s.candles.length} bars \xB7 ${bt()} \xB7 ${ae()} \xB7 live ${a<1500?"now":`${(a/1e3).toFixed(1)}s`}`)}}async function Un(){if(s.liveInFlight||s.replay||!s.settings.live)return;s.liveInFlight=!0;let i=s.symbol;try{let t=await Dt(`/api/live?symbol=${encodeURIComponent(i)}&interval=${encodeURIComponent(s.interval)}`);s.symbol===i&&as(t),Date.now()-s.lastRefreshAt>6e4&&(s.lastRefreshAt=Date.now(),zt({silent:!0,preserveView:!0}))}catch{}finally{s.liveInFlight=!1}}function Be(){if(s.liveTimer&&(clearInterval(s.liveTimer),s.liveTimer=null),p("live-toggle").classList.toggle("on",s.settings.live),p("set-live").checked=s.settings.live,!s.settings.live){ai(),s.spot=null;return}rs(),s.lastRefreshAt=Date.now();let i=ln.has(s.interval)?250:1500;s.liveTimer=setInterval(()=>{document.hidden||s.replay||Un()},i),Un()}function ls(){for(let i of document.querySelectorAll("#draw-tools .tool[data-tool]"))i.addEventListener("click",()=>E.setTool(i.dataset.tool));p("clear-drawings").addEventListener("click",()=>E.clearDrawings()),p("settings-clear-drawings").addEventListener("click",()=>E.clearDrawings())}function cs(i){for(let t of document.querySelectorAll("#draw-tools .tool[data-tool]"))t.classList.toggle("active",t.dataset.tool===i)}function Ce(i){document.body.classList.add("panel-open"),i&&ce(i)}function Me(i){let t=Vn(i);return s.settings.panelWidth=t,document.documentElement.style.setProperty("--panel-width",`${t}px`),t}function us(){window.matchMedia("(max-width: 720px)").matches&&document.body.classList.remove("panel-open"),p("toggle-panel").addEventListener("click",()=>{document.body.classList.toggle("panel-open")});let i=p("panel-resizer");if(i){let e=null;i.addEventListener("pointerdown",o=>{o.pointerType==="mouse"&&o.button!==0||(e={startX:o.clientX,startWidth:s.settings.panelWidth||360},i.classList.add("dragging"),i.setPointerCapture?.(o.pointerId),o.preventDefault())}),i.addEventListener("pointermove",o=>{e&&Me(e.startWidth-(o.clientX-e.startX))});let n=o=>{if(e){e=null,i.classList.remove("dragging");try{i.releasePointerCapture?.(o.pointerId)}catch{}tt()}};i.addEventListener("pointerup",n),i.addEventListener("pointercancel",n),i.addEventListener("dblclick",()=>{Me(360),tt()}),window.addEventListener("resize",()=>Me(s.settings.panelWidth))}p("close-panel").addEventListener("click",()=>{document.body.classList.remove("panel-open")}),p("open-search").addEventListener("click",De),p("quick-search").addEventListener("click",De),p("open-indicators").addEventListener("click",()=>Ce("indicators")),p("open-settings").addEventListener("click",()=>Ce("settings")),p("open-alert").addEventListener("click",zn),p("new-alert").addEventListener("click",zn),p("close-alert").addEventListener("click",Le),p("create-alert").addEventListener("click",Mo),p("alert-modal").addEventListener("mousedown",e=>{e.target===p("alert-modal")&&Le()}),p("close-indicator-modal").addEventListener("click",te),p("indicator-modal-done").addEventListener("click",te),p("indicator-modal-remove").addEventListener("click",()=>{let e=Yt;te(),e&&pn(e)}),p("indicator-modal-visible").addEventListener("change",e=>{let n=s.active.find(o=>o.id===Yt);n&&(n.hidden=!e.target.checked,tt(),at())}),p("indicator-modal").addEventListener("mousedown",e=>{e.target===p("indicator-modal")&&te()}),p("close-drawing-modal").addEventListener("click",xe),p("drawing-modal-done").addEventListener("click",xe),p("drawing-modal-duplicate").addEventListener("click",()=>{if(!xt)return;let e=E.duplicateDrawing(xt);pt(),e&&Ae(e)}),p("drawing-modal-lock").addEventListener("change",e=>{xt&&(E.setDrawingLocked(xt,e.target.checked),pt())}),p("drawing-modal-remove").addEventListener("click",()=>{let e=xt;xe(),e&&(E.removeDrawing(e),pt())}),p("drawing-modal").addEventListener("mousedown",e=>{e.target===p("drawing-modal")&&xe()}),p("interval-btn").addEventListener("click",e=>{e.stopPropagation(),p("charttype-menu").hidden=!0,p("interval-menu").hidden=!p("interval-menu").hidden}),p("charttype-btn").addEventListener("click",e=>{e.stopPropagation(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!p("charttype-menu").hidden});for(let e of document.querySelectorAll("#charttype-menu [data-charttype]"))e.addEventListener("click",()=>{Q("chartType",e.dataset.charttype),p("charttype-menu").hidden=!0,ze()});document.addEventListener("click",e=>{e.target.closest(".tv-menu-wrap")||(p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0)}),p("undo-btn").addEventListener("click",Gn),p("redo-btn").addEventListener("click",nn),p("replay-btn").addEventListener("click",()=>{s.replay?Vt(!0):ko(),p("replay-btn").classList.toggle("active",!!s.replay)}),p("replay-play").addEventListener("click",Lo),p("replay-step").addEventListener("click",Eo),p("replay-exit").addEventListener("click",()=>Vt(!0)),p("fullscreen").addEventListener("click",async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}}),p("zoom-in").addEventListener("click",()=>E.zoomBy(.75)),p("zoom-out").addEventListener("click",()=>E.zoomBy(1.33)),p("scroll-left").addEventListener("click",()=>E.scrollBy(-1)),p("scroll-right").addEventListener("click",()=>E.scrollBy(1)),p("detail-technicals").addEventListener("click",e=>{e.target.closest("[data-tech-tab]")&&Ce(e.target.closest("[data-tech-tab]").dataset.techTab)}),p("new-indicator").addEventListener("click",()=>{Ce("indicators"),ii(null)}),p("close-editor").addEventListener("click",oi),p("run-indicator").addEventListener("click",()=>sn(!1)),p("save-indicator").addEventListener("click",()=>sn(!0)),p("refresh").addEventListener("click",()=>zt()),p("live-toggle").addEventListener("click",()=>Q("live",!s.settings.live));let t=p("export-csv");t&&t.addEventListener("click",es);for(let e of document.querySelectorAll(".tab"))e.addEventListener("click",()=>ce(e.dataset.tab));for(let e of document.querySelectorAll(".snippet"))e.addEventListener("click",()=>{let n=Yo[e.dataset.snippet];n&&Vo(n)});p("snapshot").addEventListener("click",()=>{try{let e=E.snapshot(),n=document.createElement("a");n.href=e,n.download=`${s.symbol}-${s.interval}.png`,document.body.appendChild(n),n.click(),n.remove()}catch{At("Could not export the chart image.",!0)}}),p("watchlist-form").addEventListener("submit",e=>{e.preventDefault(),ns()}),p("set-chart-type").addEventListener("change",e=>Q("chartType",e.target.value)),p("set-background").addEventListener("input",e=>Q("background",e.target.value)),p("set-grid-color").addEventListener("input",e=>Q("gridColor",e.target.value)),p("set-up-color").addEventListener("input",e=>Q("upColor",e.target.value)),p("set-down-color").addEventListener("input",e=>Q("downColor",e.target.value)),p("set-up-border-color").addEventListener("input",e=>Q("upBorderColor",e.target.value)),p("set-down-border-color").addEventListener("input",e=>Q("downBorderColor",e.target.value)),p("set-up-wick-color").addEventListener("input",e=>Q("upWickColor",e.target.value)),p("set-down-wick-color").addEventListener("input",e=>Q("downWickColor",e.target.value)),p("set-border-visible").addEventListener("change",e=>Q("borderVisible",e.target.checked)),p("set-wick-visible").addEventListener("change",e=>Q("wickVisible",e.target.checked)),p("set-line-color").addEventListener("input",e=>Q("lineColor",e.target.value)),p("set-grid").addEventListener("change",e=>Q("showGrid",e.target.checked)),p("set-log").addEventListener("change",e=>Q("logScale",e.target.checked)),p("set-live").addEventListener("change",e=>Q("live",e.target.checked)),p("set-chart-shift").addEventListener("change",e=>Q("chartShift",Yn(e.target.value))),p("reset-view").addEventListener("click",()=>E.resetView()),p("settings-reset-scale").addEventListener("click",()=>E.resetPriceScale())}function ds(){let i=p("indicator-code");i.addEventListener("input",se),i.addEventListener("scroll",ni),i.addEventListener("keydown",t=>{if(t.key==="Tab"){t.preventDefault();let e=i.selectionStart,n=i.selectionEnd;i.value=`${i.value.slice(0,e)}  ${i.value.slice(n)}`,i.selectionStart=i.selectionEnd=e+2,se()}(t.metaKey||t.ctrlKey)&&t.key==="Enter"&&(t.preventDefault(),sn(!1))})}function hs(){document.addEventListener("keydown",i=>{let t=document.activeElement?.tagName,e=t==="INPUT"||t==="TEXTAREA"||t==="SELECT",n=i.metaKey||i.ctrlKey;if(n&&i.key.toLowerCase()==="k"){i.preventDefault(),De();return}i.key==="/"&&!e&&(i.preventDefault(),De()),n&&i.key.toLowerCase()==="z"&&!e&&(i.preventDefault(),i.shiftKey?nn():Gn()),n&&i.key.toLowerCase()==="y"&&!e&&(i.preventDefault(),nn()),i.key==="Escape"&&(E.cancelAction(),Te(),Le(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0),(i.key==="Delete"||i.key==="Backspace")&&!e&&E.selectedId&&(i.preventDefault(),E.deleteSelected())})}function ps(){E.onRenderStats=t=>{s.renderStats=t,Xn()},E.onDrawingsChange=t=>{let e=Array.isArray(t)?t:[],n=e.filter(ee),o=e.filter(h=>h&&!ee(h)),r=cn(),a=Ht(),l=Je(r),c=Je(a),u=JSON.stringify(l)!==JSON.stringify(n),d=JSON.stringify(c)!==JSON.stringify(o);if(!s.applyingHistory&&(u||d)){let h=u?{key:r,list:l}:{key:a,list:c};s.undoStack.push(h),s.undoStack.length>40&&s.undoStack.shift(),s.redoStack=[]}n.length?s.drawings[r]=n:delete s.drawings[r];for(let h of Object.keys(s.drawings)){if(h===r||h.split("|")[0]!==s.symbol)continue;let m=s.drawings[h];if(!Array.isArray(m))continue;let f=m.filter(v=>!ee(v));f.length?s.drawings[h]=f:delete s.drawings[h]}o.length?s.drawings[a]=o:delete s.drawings[a],un(),pt(),dn()},E.onToolChange=t=>cs(t),E.onViewChange=()=>bo(),E.onLegendClick=t=>on(t),E.onDrawingClick=t=>Ae(t);let i=()=>{E.count&&(s.views[Ht()]=E.getViewState()),Ft()};window.addEventListener("beforeunload",i),document.addEventListener("visibilitychange",()=>{document.hidden&&i()})}async function fs(){globalThis.__pyview={chart:E,state:s,listBuiltins:()=>Et.map(i=>({id:i.id,name:i.name,pane:i.pane})),visible:()=>E.visible(),legendHits:()=>E.legendHits.map(i=>({...i})),runBuiltin:i=>{let t=Et.find(e=>e.id===i);return t?Kt(t,re(s.candles),{},{meta:s.dataMeta,precision:E.precision}):{ok:!1,error:"unknown indicator: "+i}}},Ln(),ps(),_o(),us(),ds(),hs(),ls(),ms();try{s.meta=await Dt("/api/meta")}catch{s.meta=io(),s.metaOffline=!0,At(Hn,!0),yt("Offline \xB7 retrying")}if(await yo(),Me(s.settings.panelWidth),!s.active.length)for(let i of[Rt,"builtin:sessions","builtin:liquidity"]){let t=Et.find(e=>e.id===i);t&&s.active.push({id:t.id,sourceId:t.id,name:t.name,pane:t.pane,code:t.code,allowEmpty:t.allowEmpty,inputs:{},hidden:!1})}E.setOptions(si()),E.setChartShift(s.settings.chartShift),p("symbol-input").value=s.symbol,Fe(),hn(),$e(),jt(),oe(),pt(),Xt(),le(),_t(),Zt(),Ct(),ri(),ze(),dn(),Be(),Fn(),s.clockTimer=setInterval(Fn,1e3),ce(s.tab),s.quoteTimer=setInterval(()=>{document.hidden||Ie()},5e3),await zt(),Ie(),s.metaOffline&&ui()}async function ui(i=0){clearTimeout(s.metaRetry);try{let t=await Dt("/api/meta");if(!t||!Array.isArray(t.intervals)||!t.intervals.length)throw new Error("Invalid server metadata");if(s.meta=t,s.metaOffline=!1,!t.intervals.some(n=>n.id===s.interval)){let n=t.intervals.find(o=>o.id===t.defaultInterval);s.interval=n?n.id:t.intervals[0].id}let e=t.intervals.find(n=>n.id===s.interval);e&&!e.ranges.some(n=>n.id===s.range)&&(s.range=Kn(e)),hn(),$e(),p("chart-message").textContent===Hn&&ie(),yt("Connected"),s.candles.length||zt();return}catch{s.metaOffline=!0}i<20&&(s.metaRetry=setTimeout(()=>ui(i+1),Math.min(3e4,2e3+i*1e3)))}function ms(){p("indicator-code").value=qe,se(),p("indicator-name").value="My indicator"}fs();
//# sourceMappingURL=app.js.map
