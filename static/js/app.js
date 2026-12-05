var Ni=Object.defineProperty;var Ii=(i,t)=>{for(var e in t)Ni(i,e,{get:t[e],enumerable:!0})};var xe={background:"#131722",grid:"#1e2430",border:"#2a2e39",text:"#9aa4b8",textStrong:"#dfe4ee",textMuted:"#787b86",crosshair:"#7c8798",badge:"#3a3f4b",volumeUp:"rgba(38, 166, 154, 0.45)",volumeDown:"rgba(239, 83, 80, 0.45)",drawing:"#f0b90b"},vt=12,Pi=4,Ri=[0,.236,.382,.5,.618,.786,1],Fi=new Set(["trendline","hline","rect","fib","measure","longpos","shortpos","frvp","eraser"]),Pn={accountSize:1e4,riskPercent:1,lotSize:1,leverage:1,qtyPrecision:2},ht=24,zi=new Set(["longpos","shortpos"]),tn={color:"#f0b90b",lineWidth:1.4,lineStyle:"solid"},Rn={solid:[],dashed:[6,4],dotted:[2,3]};function $i(i){let t=i&&i.settings||{},e=Rn[t.lineStyle]?t.lineStyle:tn.lineStyle,n=typeof t.color=="string"&&/^#[0-9a-f]{6}$/i.test(t.color)?t.color:tn.color,o=Math.min(Math.max(Number(t.lineWidth)||tn.lineWidth,.5),8);return{color:n,width:o,lineStyle:e,dash:Rn[e]}}var T=(i,t,e)=>Math.min(Math.max(i,t),e),Ce=new Map;function pt(i,t){let e=`${i}|${t}`,n=Ce.get(e);if(n!==void 0)return n;let o=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(i||"");if(!o)return i;let a=`rgba(${parseInt(o[1],16)}, ${parseInt(o[2],16)}, ${parseInt(o[3],16)}, ${t})`;return Ce.size>256&&Ce.clear(),Ce.set(e,a),a}var Se=new Map;function Fn(i){let t=String(i||""),e=Se.get(t);if(e)return e;let n=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(t),o=.09;n&&(o=(.2126*parseInt(n[1],16)+.7152*parseInt(n[2],16)+.0722*parseInt(n[3],16))/255);let a=o>.55?{base:"#5d606b",strong:"#131722",muted:"#787b86"}:{base:"#9aa4b8",strong:"#dfe4ee",muted:"#787b86"};return Se.size>32&&Se.clear(),Se.set(t,a),a}var zn=new Map;function _t(i){let t=zn.get(i);return t||(t=new Intl.NumberFormat("en-US",{minimumFractionDigits:i,maximumFractionDigits:i}),zn.set(i,t)),t}function $n(i,t){if(!Number.isFinite(i)||i<=0)return 1;let e=i/Math.max(1,t),n=Math.pow(10,Math.floor(Math.log10(e))),o=e/n,a=10;return o<=1?a=1:o<=2?a=2:o<=2.5?a=2.5:o<=5&&(a=5),a*n}var Bi=i=>!Number.isFinite(i)||i<=0?2:T(Math.ceil(-Math.log10(i)),0,8);function Bn(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function Oi(i,t,e,n,o,a){let r=o-e,l=a-n,c=r*r+l*l;if(c===0)return Math.hypot(i-e,t-n);let u=((i-e)*r+(t-n)*l)/c;return u=T(u,0,1),Math.hypot(i-(e+u*r),t-(n+u*l))}var Me=class{constructor(t,e){if(this.canvas=t,this.ctx=t.getContext("2d"),this.overlay=e,this.octx=e.getContext("2d"),this.options={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#26a69a",downColor:"#ef5350",upBorderColor:"#26a69a",downBorderColor:"#ef5350",upWickColor:"#26a69a",downWickColor:"#ef5350",borderVisible:!0,wickVisible:!0,lineColor:"#4c9aff"},this.ui=Fn(this.options.background),this.volumeVisible=!0,this.meta={},this.timezone=null,this.indicators=[],this.drawings=[],this.tool="cursor",this.selectedId=null,this.pendingDrawing=null,this.dragging=null,this.panning=null,this.manualScale=null,this.axisDrag=null,this.timeDrag=null,this.lastPrice=null,this.mouse={x:null,y:null,inside:!1},this.pointers=new Map,this.pinch=null,this.momentum=null,this.legendHits=[],this.onLegendClick=null,this.profileCache=new WeakMap,this.outcomeCache=new WeakMap,this.width=10,this.height=10,this.count=0,this.view={offset:0,count:120},this.chartShift=10,this.precision=5,this.geom=null,this.needsBase=!0,this.needsOverlay=!0,this.frame=null,this.labelCache=new Map,this.heikin=null,this.barStepCache=null,this.onRenderStats=null,this.onDrawingsChange=null,this.onViewChange=null,this.onToolChange=null,this.onDrawingClick=null,this.raf=typeof requestAnimationFrame=="function"?o=>requestAnimationFrame(o):o=>setTimeout(o,16),this.bindEvents(),typeof ResizeObserver<"u"){this.resizeObserver=new ResizeObserver(()=>this.resize());for(let o of[t.parentElement,document.documentElement])o&&this.resizeObserver.observe(o)}let n=globalThis.window;n?.addEventListener?.("resize",()=>this.resize()),n?.addEventListener?.("orientationchange",()=>this.resize()),document.addEventListener("fullscreenchange",()=>this.resize()),n?.visualViewport?.addEventListener?.("resize",()=>this.resize()),this.resize()}setData(t,e={},{preserveView:n=!1}={}){let o=t.length;this.times=new Float64Array(o),this.open=new Float64Array(o),this.high=new Float64Array(o),this.low=new Float64Array(o),this.close=new Float64Array(o),this.volume=new Float64Array(o);for(let r=0;r<o;r++){let l=t[r];this.times[r]=l[0],this.open[r]=l[1],this.high[r]=l[2],this.low[r]=l[3],this.close[r]=l[4],this.volume[r]=l[5]||0}let a=this.count;if(this.count=o,this.meta=e||{},this.formatters=this.buildFormatters(this.timezone||this.meta.timezone||"UTC"),this.precision=this.pickPrecision(o?this.close[o-1]:1,this.meta),this.labelCache.clear(),this.heikin=null,this.lastPrice=null,this.barStepCache=null,n&&a>0){let r=o-a;this.view={offset:this.view.offset+Math.max(0,r),count:this.view.count}}else this.autoView(),this.manualScale=null;this.syncDrawingAnchors(),this.invalidate()}setIndicators(t){this.indicators=(t||[]).filter(e=>e&&e.ok),this.invalidate()}updateSpot(t,e=null){if(!this.count||!Number.isFinite(t))return!1;let n=this.count-1;return e!==null&&this.times[n]>e?!1:(this.close[n]=t,this.open[n]=Number.isFinite(this.open[n])?this.open[n]:t,this.high[n]=Math.max(this.high[n],t),this.low[n]=Math.min(this.low[n],t),this.lastPrice=t,this.precision=this.pickPrecision(t,this.meta),this.invalidate(),!0)}updateLive(t,e=null){if(!this.count)return!1;let n=!1,o=0,a=this.count,r=a-1,l=(u,d)=>{this.times[u]=d[0],this.open[u]=d[1],this.high[u]=d[2],this.low[u]=d[3],this.close[u]=d[4],this.volume[u]=d[5]||0,n=!0},c=u=>{let d=(h,m)=>{let f=new Float64Array(this.count+1);return f.set(h),f[this.count]=m,f};this.times=d(this.times,u[0]),this.open=d(this.open,u[1]),this.high=d(this.high,u[2]),this.low=d(this.low,u[3]),this.close=d(this.close,u[4]),this.volume=d(this.volume,u[5]||0),this.count+=1,o+=1,n=!0};for(let u of t||[])if(!(!Array.isArray(u)||u.length<5)){if(this.count&&u[0]===this.times[this.count-1])l(this.count-1,u);else if(this.count&&u[0]>this.times[this.count-1])c(u);else for(let d=Math.max(0,this.count-24);d<this.count;d++)if(this.times[d]===u[0]){l(d,u);break}}if(Number.isFinite(e)&&(this.lastPrice=e),!n&&!Number.isFinite(e))return!1;if(o){let u=this.view.offset+this.view.count-a;u>=-.5&&(this.view.offset=this.clampOffset(this.count-this.view.count+Math.max(0,u))),this.heikin=null}return this.precision=this.pickPrecision(this.close[this.count-1],this.meta),this.invalidate(),!0}setOptions(t){this.options={...this.options,...t},this.ui=Fn(this.options.background),this.invalidate()}setVolumeVisible(t){let e=!!t;e!==this.volumeVisible&&(this.volumeVisible=e,this.invalidate())}setDrawings(t){this.drawings=Array.isArray(t)?t.filter(Boolean):[],this.syncDrawingAnchors(),this.selectedId&&!this.drawings.some(e=>e.id===this.selectedId)&&(this.selectedId=null),this.reanchorDrawings(),this.invalidate()}getDrawings(){return this.drawings}setTool(t){this.tool=t||"cursor",this.pendingDrawing=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy",this.onToolChange?.(this.tool),this.invalidateOverlay()}cancelAction(){this.pendingDrawing=null,this.selectedId=null,this.setTool("cursor"),this.invalidate()}deleteSelected(){!this.selectedId||this.getDrawing(this.selectedId)?.locked||(this.drawings=this.drawings.filter(e=>e.id!==this.selectedId),this.selectedId=null,this.emitDrawings(),this.invalidate())}removeDrawing(t){let e=this.drawings.length;this.drawings=this.drawings.filter(n=>n.id!==t),this.drawings.length!==e&&(this.selectedId===t&&(this.selectedId=null),this.emitDrawings(),this.invalidate())}selectDrawing(t){let e=this.getDrawing(t);return this.selectedId=e?e.id:null,this.invalidate(),!!e}duplicateDrawing(t){let e=this.getDrawing(t);if(!e)return null;let n=JSON.parse(JSON.stringify(e));return n.id=`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,n.locked=!1,n.p1={...n.p1,index:n.p1.index+4},n.p2&&(n.p2={...n.p2,index:n.p2.index+4}),this.drawings.push(n),this.selectedId=n.id,this.emitDrawings(),this.invalidate(),n.id}setDrawingLocked(t,e){let n=this.getDrawing(t);n&&(n.locked=!!e,this.emitDrawings(),this.invalidate())}getViewState(){return{offset:this.view.offset,count:this.view.count,manualScale:this.manualScale?{...this.manualScale}:null}}setViewState(t){if(!t||!this.count)return!1;let e=T(Number(t.count)||this.view.count,vt,Math.max(vt,this.count));this.view={offset:this.clampOffset(Number(t.offset)||0,e),count:e};let n=t.manualScale;return this.manualScale=n&&Number.isFinite(n.min)&&Number.isFinite(n.max)&&n.max>n.min?{min:n.min,max:n.max}:null,this.invalidate(),!0}clearDrawings(){this.drawings=[],this.selectedId=null,this.pendingDrawing=null,this.emitDrawings(),this.invalidate()}emitDrawings(){this.stampDrawingTimes(),this.onDrawingsChange?.(this.drawings)}indexAt(t){if(!this.count||!Number.isFinite(t))return 0;let e=this.times[0],n=this.times[this.count-1],o=this.barStepMs();if(t<=e)return(t-e)/o;if(t>=n)return this.count-1+(t-n)/o;let a=0,r=this.count-1;for(;a<r;){let d=a+r>>1;this.times[d]<t?a=d+1:r=d}let l=a,c=Math.max(0,l-1),u=this.times[l]-this.times[c];return u<=0?l:c+T((t-this.times[c])/u,0,1)}stampDrawingTimes(){for(let t of this.drawings){if(!t||!t.p1)continue;let e=this.timeAt(t.p1.index);if(Number.isFinite(e)&&(t.p1={...t.p1,time:e}),t.p2){let n=this.timeAt(t.p2.index);Number.isFinite(n)&&(t.p2={...t.p2,time:n})}if(t.type==="longpos"||t.type==="shortpos"){let n=t.p2&&Number.isFinite(t.p2.index)?t.p2.index:t.p1.index+ht;t.bars=Math.max(1,Math.round(n-t.p1.index))}}}reanchorDrawings(){if(this.count){for(let t of this.drawings)if(!(!t||!t.p1)){if(Number.isFinite(t.p1.time))t.p1={...t.p1,index:this.indexAt(t.p1.time)};else if(Number.isFinite(t.p1.index)){let e=this.timeAt(t.p1.index);Number.isFinite(e)&&(t.p1={...t.p1,time:e})}if(t.p2){if(Number.isFinite(t.p2.time))t.p2={...t.p2,index:this.indexAt(t.p2.time)};else if(Number.isFinite(t.p2.index)){let e=this.timeAt(t.p2.index);Number.isFinite(e)&&(t.p2={...t.p2,time:e})}}if(t.type==="longpos"||t.type==="shortpos"){let e=Number.isFinite(t.bars)&&t.bars>=2?Math.round(t.bars):T(Math.round((t.p2&&Number.isFinite(t.p2.index)?t.p2.index:t.p1.index+ht)-t.p1.index),2,240);t.bars=e,t.p1={...t.p1,index:T(t.p1.index,0,this.count-1)},t.p2={...t.p2,index:t.p1.index+e}}}}}setTimezone(t){let e=t||"UTC";e===this.timezone&&this.formatters||(this.timezone=e,this.formatters=this.buildFormatters(e),this.labelCache.clear(),this.invalidate())}autoView(){if(!this.count){this.view={offset:0,count:120};return}let t=Math.min(this.count,190),e=this.count-t;this.view={offset:e>0?this.clampOffset(e+this.chartShift,t):0,count:t}}setChartShift(t){let e=T(Math.round(Number(t)||0),0,60);if(e===this.chartShift)return;let n=this.count,o=n?Math.abs(this.view.offset+this.view.count-n-this.chartShift)<1.5:!0;if(this.chartShift=e,n){let a=o?this.view.count>=n?0:Math.max(0,n-this.view.count+e):this.view.offset;this.view={offset:this.clampOffset(a,this.view.count),count:this.view.count}}this.invalidate()}minOffset(t=this.count,e=this.view.count){return t?-Math.max(0,Math.min(e,t)-vt):0}maxOffset(t=this.count,e=this.view.count){return t?Math.max(0,t-Math.min(Math.max(vt,1),e)):0}clampOffset(t,e=this.view.count){return T(t,this.minOffset(this.count,e),this.maxOffset(this.count,e))}resetView(){this.autoView(),this.manualScale=null,this.invalidate()}resetPriceScale(){this.manualScale=null,this.invalidate()}pickPrecision(t,e={}){return 5}buildFormatters(t){let e=n=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:t,...n})}catch{return new Intl.DateTimeFormat("en-US",n)}};return{time:e({hour:"2-digit",minute:"2-digit",hour12:!1}),day:e({month:"short",day:"numeric"}),dayYear:e({month:"short",day:"numeric",year:"numeric"}),month:e({month:"short",year:"2-digit"}),full:e({month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:!1}),dayKey:e({year:"numeric",month:"2-digit",day:"2-digit"})}}formatCached(t,e){let n=`${t}|${e}`,o=this.labelCache.get(n);if(o)return o;let a=this.formatters?.[t]||this.formatters?.time,r=a?a.format(e):"";return this.labelCache.size>6e3&&this.labelCache.clear(),this.labelCache.set(n,r),r}isIntraday(){return["1m","5m","15m","30m","1h"].includes(this.meta.interval)}priceLabel(t,e=this.precision){return Number.isFinite(t)?_t(e).format(t):"\u2014"}resize(){let t=this.canvas.parentElement;if(!t)return;let e=t.getBoundingClientRect(),n=Math.max(120,Math.floor(e.width)),o=Math.max(120,Math.floor(e.height)),a=window.devicePixelRatio||1;if(!(n===this.width&&o===this.height&&a===this.dpr)){this.width=n,this.height=o,this.dpr=a;for(let r of[this.canvas,this.overlay])r.width=Math.floor(this.width*a),r.height=Math.floor(this.height*a),r.style.width=`${this.width}px`,r.style.height=`${this.height}px`,r.getContext("2d").setTransform(a,0,0,a,0,0);this.invalidate()}}layout(){let e=Number.isFinite(this.precision)?this.precision:5,n=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:0,o=_t(e).format(Number.isFinite(n)?n:0),a=T(Math.ceil(o.length*6.6)+16,72,150),r=8,l=24,c=38,u=Math.max(c+20,this.width-a),d=u-c,h=Math.max(20,this.height-r-l),m=this.indicators.filter(k=>k.pane==="separate").slice(0,Pi),f=6,v=m.length?T(h*.18,50,110):0,g=Math.max(70,h-m.length*(v+f)),y=this.volumeVisible?Math.min(g*.17,84):0,b=g-y-(y?6:0),w={x:c,y:r,w:d,h:b},x={x:c,y:r+b+(y?6:0),w:d,h:y},C=[],M=r+g+f;for(let k=0;k<m.length;k++)C.push({x:c,y:M,w:d,h:v}),M+=v+f;return{padLeft:38,padRight:a,padTop:r,padBottom:l,plotLeft:c,plotRight:u,usableWidth:d,plotHeight:h,candleRect:w,volumeRect:x,separateRect:C,separate:m,priceHeight:g}}visible(){let t=this.count,e=T(this.view.count,Math.min(vt,t),Math.max(vt,t)),n=this.clampOffset(this.view.offset,e);return this.view={offset:n,count:e},{offset:n,count:e,start:Math.max(0,Math.floor(n)),end:Math.min(t,Math.ceil(n+e))}}priceExtent(t,e){let n=1/0,o=-1/0;for(let r=t;r<e;r++)this.low[r]<n&&(n=this.low[r]),this.high[r]>o&&(o=this.high[r]);for(let r of this.indicators)if(r.pane!=="separate"){for(let l of r.plots)if(l.type!=="histogram")for(let c=t;c<e;c++){let u=l.values[c];u!=null&&(u<n&&(n=u),u>o&&(o=u))}}if(Number.isFinite(this.lastPrice)&&(n=Math.min(n,this.lastPrice),o=Math.max(o,this.lastPrice)),!Number.isFinite(n)||!Number.isFinite(o))return{min:0,max:1};n===o&&(n-=1,o+=1);let a=(o-n)*.07;return{min:n-a,max:o+a}}paneExtent(t){let e=1/0,n=-1/0;for(let a of t.plots)if(a.type!=="histogram")for(let r=0;r<a.values.length;r++){let l=a.values[r];l!=null&&(l<e&&(e=l),l>n&&(n=l))}t.plots.some(a=>a.type==="histogram")&&(e=Math.min(e,0),n=Math.max(n,0));for(let a of t.levels||[])e=Math.min(e,a.value),n=Math.max(n,a.value);if(!Number.isFinite(e)||!Number.isFinite(n))return{min:0,max:1};e===n&&(e-=1,n+=1);let o=(n-e)*.1;return{min:e-o,max:n+o}}axisScale(t,e,n){if(this.options.logScale&&t.min>0){let a=Math.log(t.min),r=Math.log(t.max);return{toY:l=>e+(r-Math.log(Math.max(l,t.min*1e-6)))/(r-a)*n,toPrice:l=>Math.exp(r-(l-e)/n*(r-a))}}return{toY:a=>e+(t.max-a)/(t.max-t.min)*n,toPrice:a=>t.max-(a-e)/n*(t.max-t.min)}}heikinArrays(){if(this.heikin)return this.heikin;let t=this.count,e=new Float64Array(t),n=new Float64Array(t),o=new Float64Array(t),a=new Float64Array(t);for(let r=0;r<t;r++){let l=(this.open[r]+this.high[r]+this.low[r]+this.close[r])/4,c=r===0?(this.open[r]+this.close[r])/2:(e[r-1]+a[r-1])/2;e[r]=c,a[r]=l,n[r]=Math.max(this.high[r],c,l),o[r]=Math.min(this.low[r],c,l)}return this.heikin={open:e,high:n,low:o,close:a},this.heikin}invalidate(){this.needsBase=!0,this.needsOverlay=!0,this.onViewChange?.(),this.schedule()}invalidateOverlay(){this.needsOverlay=!0,this.schedule()}schedule(){this.frame||(this.frame=this.raf(()=>{this.frame=null,this.flush()}))}flush(){this.needsBase&&(this.needsBase=!1,this.drawBase(),this.needsOverlay=!0),this.needsOverlay&&(this.needsOverlay=!1,this.drawOverlay())}drawBase(){let t=performance.now(),e=this.ctx;if(e.clearRect(0,0,this.width,this.height),e.fillStyle=this.options.background,e.fillRect(0,0,this.width,this.height),!this.count){e.fillStyle=this.ui.base,e.font="13px ui-sans-serif, system-ui, -apple-system, sans-serif",e.textAlign="center",e.textBaseline="middle",e.fillText("No data",this.width/2,this.height/2),this.geom=null,this.onRenderStats?.({ms:performance.now()-t,bars:0,indicators:this.indicators.length});return}let n=this.layout(),{start:o,end:a,offset:r,count:l}=this.visible();if(a<=o)return;let c=this.manualScale?{min:this.manualScale.min,max:this.manualScale.max}:this.priceExtent(o,a),u=this.axisScale(c,n.candleRect.y,n.candleRect.h),d=f=>n.plotLeft+n.usableWidth*((f-r+.5)/l),h=n.usableWidth/l,m=0;for(let f=o;f<a;f++)m=Math.max(m,this.volume[f]);m||(m=1),this.geom={layout:n,xOf:d,toY:u.toY,toPrice:u.toPrice,extent:c,start:o,end:a,offset:r,count:l,barWidth:h,volumeMax:m,paneExtents:n.separate.map(f=>this.paneExtent(f))},this.options.showGrid&&this.drawGrid(e,this.geom),this.drawIndicatorShapes(e,this.geom,"back"),this.volumeVisible&&this.drawVolume(e,this.geom),this.drawPriceSeries(e,this.geom),this.drawOverlays(e,this.geom),this.drawMarkers(e,this.geom),this.drawIndicatorShapes(e,this.geom,"front"),this.drawSeparatePanes(e,this.geom),this.drawAxes(e,this.geom),this.drawLastPrice(e,this.geom),this.drawDrawings(e,this.geom),this.onRenderStats?.({ms:performance.now()-t,bars:a-o,indicators:this.indicators.length})}drawGrid(t,e){let{layout:n,extent:o,toY:a,start:r,end:l}=e,c=$n(o.max-o.min,T(n.candleRect.h/26,6,40)),u=this.precision;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.lineWidth=1,t.strokeStyle=this.options.gridColor;let d=_t(u),h=Math.ceil(o.min/c)*c,m=this.lastPaneBottom(n);t.beginPath();for(let y=h;y<=o.max;y+=c){let b=Math.round(a(y))+.5;b<n.candleRect.y-1||b>n.candleRect.y+n.candleRect.h+1||(t.moveTo(n.plotLeft,b),t.lineTo(n.plotRight,b))}t.stroke(),t.beginPath();for(let y of this.timeTicks(e)){let b=Math.round(e.xOf(y))+.5;t.moveTo(b,n.padTop),t.lineTo(b,m)}t.stroke();let f=Number.isFinite(this.lastPrice)?this.lastPrice:this.count?this.close[this.count-1]:null,v=Number.isFinite(f)?a(f):null,g=this.positionTagYs(e);t.fillStyle=this.ui.base;for(let y=h;y<=o.max;y+=c){let b=Math.round(a(y))+.5;b<n.candleRect.y-1||b>n.candleRect.y+n.candleRect.h+1||v!=null&&Math.abs(b-v)<13||g.some(w=>Math.abs(w-b)<11)||t.fillText(d.format(y),this.width-8,b)}}lastPaneBottom(t){if(!t.separateRect.length)return t.candleRect.y+t.candleRect.h;let e=t.separateRect[t.separateRect.length-1];return e.y+e.h}timeTicks(t){let e=Math.max(1,Math.ceil(84/Math.max(t.barWidth,1))),n=[];for(let o=t.start;o<t.end;o+=e)n.push(o);return n}drawVolume(t,e){let n=e.layout.volumeRect;if(!n.h)return;let o=Math.max(1,e.barWidth*.64),a=[[],[]],r=n.h-2;for(let c=e.start;c<e.end;c++){let u=this.volume[c]/e.volumeMax*r;a[this.close[c]>=this.open[c]?0:1].push(e.xOf(c)-o/2,n.y+n.h-u,Math.max(1,u))}let l=[pt(this.options.upColor,.45),pt(this.options.downColor,.45)];for(let c=0;c<2;c++){let u=a[c];if(u.length){t.fillStyle=l[c],t.beginPath();for(let d=0;d<u.length;d+=3)t.rect(u[d],u[d+1],o,u[d+2]);t.fill()}}t.fillStyle=this.options.gridColor,t.fillRect(n.x,n.y-4,n.w,1),t.fillStyle=this.ui.base,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="top",t.fillText(`VOL ${Bn(e.volumeMax)}`,n.x+6,n.y+2)}drawPriceSeries(t,e){let{layout:n,start:o,end:a}=e,r=this.options.chartType,l=n.candleRect;if(t.save(),t.beginPath(),t.rect(l.x,l.y,l.w,l.h),t.clip(),r==="line"||r==="area"){this.drawCloseLine(t,e,r==="area"),t.restore();return}let c=r==="heikin"?this.heikinArrays():{open:this.open,high:this.high,low:this.low,close:this.close},u=this.options.upColor,d=this.options.downColor,h=this.options.upBorderColor||u,m=this.options.downBorderColor||d,f=this.options.upWickColor||h,v=this.options.downWickColor||m,g=this.options.borderVisible!==!1,y=this.options.wickVisible!==!1;if(r==="bars"){let M=Math.max(2,Math.min(5,e.barWidth*.35));t.lineWidth=1;for(let k=o;k<a;k++){let S=c.close[k]>=c.open[k];t.strokeStyle=g?S?h:m:y?S?f:v:S?u:d;let N=Math.round(e.xOf(k))+.5,R=e.toY(c.high[k]),I=e.toY(c.low[k]),L=e.toY(c.open[k]),A=e.toY(c.close[k]);t.beginPath(),y&&(t.moveTo(N,R),t.lineTo(N,I)),t.moveTo(N-M,L),t.lineTo(N,L),t.moveTo(N,A),t.lineTo(N+M,A),t.stroke()}t.restore();return}let b=Math.max(1,Math.round((e.barWidth*.7-1)/2)*2+1),w=e.barWidth<1.5,x={up:[],down:[]},C={up:[],down:[]};for(let M=o;M<a;M++){let S=c.close[M]>=c.open[M]?"up":"down",N=Math.round(e.xOf(M)),R=e.toY(c.high[M]),I=e.toY(c.low[M]);if(w){x[S].push(N+.5,R,I);continue}let L=e.toY(c.open[M]),A=e.toY(c.close[M]),D=N-Math.floor((b-1)/2),$=Math.round(Math.min(L,A)),O=Math.max(1,Math.round(Math.abs(A-L)));C[S].push(D,$,b,O),y&&x[S].push(D+Math.floor((b-1)/2)+.5,R,I)}if(y||w)for(let M of["up","down"]){let k=x[M];if(k.length){t.strokeStyle=w?M==="up"?u:d:M==="up"?f:v,t.lineWidth=1,t.beginPath();for(let S=0;S<k.length;S+=3)t.moveTo(k[S],k[S+1]),t.lineTo(k[S],k[S+2]);t.stroke()}}for(let M of["up","down"]){let k=C[M];if(k.length){t.fillStyle=r==="hollow"?this.options.background:M==="up"?u:d,t.beginPath();for(let S=0;S<k.length;S+=4)t.rect(k[S],k[S+1],k[S+2],k[S+3]);t.fill()}}if(g)for(let M of["up","down"]){let k=C[M];if(!k.length)continue;t.strokeStyle=M==="up"?h:m,t.lineWidth=1,t.beginPath();let S=!1;for(let N=0;N<k.length;N+=4){let R=k[N+2],I=k[N+3];R<3||I<2||(t.rect(k[N]+.5,k[N+1]+.5,R-1,I-1),S=!0)}S&&t.stroke()}t.restore()}drawCloseLine(t,e,n){let{layout:o,start:a,end:r}=e,l=o.candleRect.y+o.candleRect.h;t.beginPath();let c=!1;for(let u=a;u<r;u++){let d=e.xOf(u),h=e.toY(this.close[u]);c?t.lineTo(d,h):(t.moveTo(d,h),c=!0)}t.lineWidth=1.6,t.strokeStyle=this.options.lineColor,t.stroke(),n&&(t.lineTo(e.xOf(r-1),l),t.lineTo(e.xOf(a),l),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=this.options.lineColor,t.fill(),t.restore())}drawIndicatorShapes(t,e,n="back"){let o=e.layout.candleRect,a=this.indicators.filter(r=>r.pane!=="separate");if(t.save(),t.beginPath(),t.rect(o.x,o.y,o.w,o.h),t.clip(),n==="back")for(let r of a){for(let l of r.boxes||[]){let c=e.xOf(l.x1),u=e.xOf(l.x2);if(u<o.x||c>o.x+o.w)continue;let d=e.toY(l.top),h=e.toY(l.bottom);if(h<o.y||d>o.y+o.h)continue;let m=Math.max(o.x,c-e.barWidth/2),f=Math.min(o.x+o.w,u+e.barWidth/2)-m,v=Math.max(o.y,Math.min(d,h)),g=Math.min(o.y+o.h,Math.max(d,h))-v;f<=0||g<=0||(t.fillStyle=pt(l.color||"#2962ff",l.opacity??.15),t.fillRect(m,v,f,g),l.border&&(t.strokeStyle=pt(l.border,l.borderOpacity??.8),t.lineWidth=l.borderWidth||1,t.strokeRect(m+.5,v+.5,f-1,g-1)))}for(let l of r.lines||[]){let c=e.xOf(l.x1),u=e.toY(l.y1),d=e.xOf(l.x2),h=e.toY(l.y2);Math.max(c,d)<o.x||Math.min(c,d)>o.x+o.w||(t.strokeStyle=l.color||"#787b86",t.lineWidth=l.width||1,t.setLineDash(l.dash||[]),t.beginPath(),t.moveTo(c,u),t.lineTo(d,h),t.stroke(),t.setLineDash([]))}}else for(let r of a)for(let l of r.labels||[]){let c=e.xOf(l.x),u=e.toY(l.y);if(c<o.x-80||c>o.x+o.w+80||u<o.y||u>o.y+o.h)continue;let d=l.size||10;t.font=`${d}px ui-sans-serif, system-ui, -apple-system, sans-serif`,t.textAlign=l.align==="left"?"left":l.align==="center"?"center":"right",t.textBaseline="middle";let h=String(l.text??"").split(`
`),m=d+3,f=m*h.length,v=u-f/2;if(l.background){let g=0;for(let b of h)g=Math.max(g,t.measureText(b).width);let y=t.textAlign==="left"?c-3:t.textAlign==="center"?c-g/2-4:c-g-4;t.fillStyle=l.background,t.fillRect(y,v-2,g+8,f+4)}t.fillStyle=l.color||"#dfe4ee";for(let g of h)t.fillText(g,c,v+m/2),v+=m}t.restore()}drawOverlays(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip();for(let o of this.indicators)if(o.pane!=="separate"){for(let a of o.levels||[]){let r=Math.round(e.toY(a.value))+.5;r<n.y||r>n.y+n.h||(t.strokeStyle=a.color,t.setLineDash(a.dash||[]),t.beginPath(),t.moveTo(n.x,r),t.lineTo(e.layout.plotRight,r),t.stroke())}t.setLineDash([]);for(let a of o.plots)this.drawSeries(t,a,n,e.toY,e,e.toY(0))}t.restore()}drawSeries(t,e,n,o,a,r){let l=Math.max(0,a.start),c=Math.min(e.values.length,a.end);if(e.type==="histogram"){let d=Math.max(1,a.barWidth*.62);for(let h=l;h<c;h++){let m=e.values[h];if(m==null)continue;let f=o(m);t.fillStyle=m>=0?e.colorUp:e.colorDown,t.fillRect(a.xOf(h)-d/2,Math.min(f,r),d,Math.max(1,Math.abs(r-f)))}return}t.beginPath();let u=!1;for(let d=l;d<c;d++){let h=e.values[d];if(h==null){u=!1;continue}let m=a.xOf(d),f=o(h);u?t.lineTo(m,f):(t.moveTo(m,f),u=!0)}if(e.type==="area"){t.lineWidth=e.width,t.strokeStyle=e.color,t.stroke(),t.lineTo(a.xOf(c-1),n.y+n.h),t.lineTo(a.xOf(l),n.y+n.h),t.closePath(),t.save(),t.globalAlpha=.16,t.fillStyle=e.color,t.fill(),t.restore();return}t.lineWidth=e.width,t.strokeStyle=e.color,e.dash&&t.setLineDash(e.dash),t.lineJoin="round",t.stroke(),t.setLineDash([])}drawMarkers(t,e){let n=e.layout.candleRect;t.save(),t.beginPath(),t.rect(n.x,n.y,n.w,n.h),t.clip(),t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle";for(let o of this.indicators)if(o.pane!=="separate")for(let a of o.markers||[]){if(a.index<e.start||a.index>=e.end)continue;let r={high:this.high[a.index],low:this.low[a.index]},l=a.price??(a.position==="below"?r.low:r.high),c=e.xOf(a.index),u=e.toY(l)+(a.position==="below"?9:-9),d=a.position==="below"?1:-1;t.fillStyle=a.color,t.beginPath(),t.moveTo(c,u),t.lineTo(c-4,u-d*6),t.lineTo(c+4,u-d*6),t.closePath(),t.fill(),a.text&&(t.fillStyle=a.color,t.fillText(a.text,c,u+d*10))}t.restore()}drawSeparatePanes(t,e){let n=e.layout;for(let o=0;o<n.separate.length;o++){let a=n.separate[o],r=n.separateRect[o],l=e.paneExtents[o]||this.paneExtent(a),c=this.axisScale(l,r.y,r.h),u=l.min<=0&&l.max>=0?c.toY(0):r.y+r.h,d=$n(l.max-l.min,T(r.h/48,2,4)),h=T(Number.isFinite(a.precision)?a.precision:2,Bi(d),8);t.fillStyle=this.options.gridColor,t.fillRect(r.x,r.y-3,r.w,1),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textBaseline="middle",t.textAlign="right",t.strokeStyle=this.options.gridColor;let m=Math.ceil(l.min/d)*d;for(let v=m;v<=l.max;v+=d){let g=Math.round(c.toY(v))+.5;t.beginPath(),t.moveTo(r.x,g),t.lineTo(e.layout.plotRight,g),t.stroke(),t.fillStyle=this.ui.base,t.fillText(this.priceLabel(v,h),this.width-8,g)}t.save(),t.beginPath(),t.rect(r.x,r.y,r.w,r.h),t.clip();for(let v of a.levels||[]){if(v.value<l.min||v.value>l.max)continue;let g=Math.round(c.toY(v.value))+.5;t.strokeStyle=v.color,t.setLineDash(v.dash||[]),t.beginPath(),t.moveTo(r.x,g),t.lineTo(e.layout.plotRight,g),t.stroke()}t.setLineDash([]);for(let v of a.plots)this.drawSeries(t,v,r,c.toY,e,u);t.restore();let f=0;for(let v of a.plots)if(v.type!=="histogram")for(let g=e.end-1;g>=e.start;g--){let y=v.values[g];if(y==null)continue;t.fillStyle=v.color,t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left";let b=T(c.toY(y)+f,r.y+8,r.y+r.h-8);t.fillText(this.priceLabel(y,h),e.layout.plotRight+6,b),f+=11;break}}}drawAxes(t,e){let n=e.layout;t.fillStyle=xe.border,t.fillRect(n.plotRight,0,1,this.height),t.fillRect(0,this.height-n.padBottom,this.width,1);let o=this.timeTicks(e),a=this.isIntraday();t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="center",t.textBaseline="middle",t.fillStyle=this.ui.base;let r=null;for(let l of o){let c=e.xOf(l);if(c<n.plotLeft+22||c>n.plotRight-22)continue;let u;if(this.meta.interval==="1wk"||this.meta.interval==="1mo")u=this.formatCached("month",this.times[l]);else if(a){let d=this.formatCached("dayKey",this.times[l]);u=d!==r?this.formatCached("day",this.times[l]):this.formatCached("time",this.times[l]),r=d}else u=this.formatCached("day",this.times[l]);t.fillText(u,c,this.height-n.padBottom/2)}}drawLastPrice(t,e){let n=this.count-1;if(n<0)return;let o=Number.isFinite(this.lastPrice)?this.lastPrice:this.close[n],a=e.toY(o),r=e.layout.candleRect;if(a<r.y||a>r.y+r.h)return;let c=this.close[n]>=this.open[n]?this.options.upColor:this.options.downColor;t.strokeStyle=c,t.globalAlpha=.6,t.setLineDash([3,3]),t.beginPath(),t.moveTo(e.layout.plotLeft,Math.round(a)+.5),t.lineTo(e.layout.plotRight,Math.round(a)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let u=this.priceLabel(o);t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let d=Math.min(e.layout.padRight-2,Math.max(40,t.measureText(u).width+12));t.fillStyle=c,t.fillRect(e.layout.plotRight+1,a-9,d,18),t.fillStyle="#0f131a",t.textAlign="center",t.textBaseline="middle",t.fillText(u,e.layout.plotRight+1+d/2,a)}drawDrawings(t,e){if(this.drawings.length){t.save(),t.beginPath(),t.rect(e.layout.plotLeft,e.layout.padTop,e.layout.plotRight-e.layout.plotLeft,this.lastPaneBottom(e.layout)-e.layout.padTop),t.clip();for(let n of this.drawings)this.drawDrawing(t,n,e,n.id===this.selectedId);t.restore(),this.drawDrawingScaleTags(t,e)}}positionTagYs(t){let e=[];for(let n of this.drawings){if(n.type!=="longpos"&&n.type!=="shortpos")continue;let o=this.positionLevels(n);if(o)for(let a of[o.entry,o.target,o.stop]){let r=t.toY(a);Number.isFinite(r)&&e.push(r)}}return e}drawDrawingScaleTags(t,e){let{layout:n}=e,o=Number.isFinite(this.lastPrice)?e.toY(this.lastPrice):null;for(let a of this.drawings){if(a.type!=="longpos"&&a.type!=="shortpos")continue;let r=this.positionLevels(a);if(!r)continue;let l=a.settings||{};if(l.showLabels===!1)continue;let c=[];for(let[u,d,h]of[[r.entry,l.entryColor||this.ui.strong,"entry"],[r.target,l.profitColor||this.options.upColor,"target"],[r.stop,l.lossColor||this.options.downColor,"stop"]]){let m=e.toY(u);!Number.isFinite(m)||m<n.candleRect.y||m>n.candleRect.y+n.candleRect.h||o!=null&&Math.abs(o-m)<14||c.some(f=>Math.abs(f-m)<13)||(c.push(m),this.axisTag(t,e,m,this.priceLabel(u),d))}}}drawDrawing(t,e,n,o){let{xOf:a,toY:r}=n,l=$i(e),c=o?"#ffffff":l.color,u=this.ui.strong,d=a(this.anchorIndex(e.p1)),h=r(e.p1.price),m=e.p2||e.p1,f=a(this.anchorIndex(m)),v=r(m.price);if(t.lineWidth=o?l.width+.6:l.width,t.strokeStyle=c,t.fillStyle=pt(l.color,.08),e.type==="hline"){t.setLineDash(l.dash),t.beginPath(),t.moveTo(n.layout.plotLeft,h),t.lineTo(n.layout.plotRight,h),t.stroke(),t.setLineDash([]),this.axisTag(t,n,h,this.priceLabel(e.p1.price),c),o&&(t.fillStyle=u,t.beginPath(),t.arc(n.layout.plotRight-7,h,3.5,0,Math.PI*2),t.fill());return}if(e.type==="trendline"||e.type==="measure"){if(t.setLineDash(l.dash),t.beginPath(),t.moveTo(d,h),t.lineTo(f,v),t.stroke(),t.setLineDash([]),o){t.fillStyle=u;for(let[x,C]of[[d,h],[f,v]])t.beginPath(),t.arc(x,C,3.5,0,Math.PI*2),t.fill()}if(e.type==="measure"){let x=m.price-e.p1.price,C=e.p1.price?x/e.p1.price*100:0,M=Math.round(this.anchorIndex(m)-this.anchorIndex(e.p1)),k=x>=0?"+":"",S=[`${k}${this.priceLabel(x)} (${k}${C.toFixed(2)}%)`,`${M} bars`],N=(d+f)/2,R=Math.min(h,v)-34;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif";let I=Math.max(...S.map(L=>t.measureText(L).width))+16;t.fillStyle="rgba(19, 23, 34, 0.92)",t.fillRect(N-I/2,R-8,I,34),t.strokeStyle=c,t.lineWidth=1,t.strokeRect(N-I/2,R-8,I,34),t.fillStyle=x>=0?"#26a69a":"#ef5350",t.textAlign="center",t.textBaseline="middle",t.fillText(S[0],N,R+2),t.fillStyle=this.ui.base,t.fillText(S[1],N,R+17)}return}if(e.type==="longpos"||e.type==="shortpos"){let x=this.positionMetrics(e);if(!x)return;let{levels:C,long:M,qty:k,rr:S,pnl:N,pnlAt:R,settings:I,outcome:L}=x,A=r(C.entry),D=r(C.stop),$=r(C.target),O=this.positionBounds(e,n),U=n.layout.plotLeft,it=n.layout.plotRight,Mt=Math.max(6,Math.min(O.right-O.left,240)),V=Math.min(Math.max(O.left,U),it-6),Z=Math.min(Math.max(O.right,U+6),it);O.right<U?(V=U+1,Z=Math.min(it,V+Mt)):O.left>it?(Z=it-1,V=Math.max(U,Z-Mt)):Z-V<6&&(Z=Math.min(it,V+6),V=Math.max(U,Z-6));let gt=Math.min(A,$),Vt=Math.max(A,$),Dt=Math.min(A,D),Yt=Math.max(A,D),bt=typeof I.profitColor=="string"?I.profitColor:this.options.upColor,Ct=typeof I.lossColor=="string"?I.lossColor:this.options.downColor,oe=typeof I.entryColor=="string"?I.entryColor:this.ui.strong,Dn=I.showLabels!==!1,F=L?T(n.xOf(L.index),V,Z):Z,P=Math.max(V,F),z=Number.isFinite(this.lastPrice)?this.lastPrice:C.entry,B=Math.min(C.entry,C.stop,C.target),W=Math.max(C.entry,C.stop,C.target),X=Math.min(Math.max(z,B),W),H=T(r(X),Math.min(gt,Dt),Math.max(Vt,Yt)),J=Math.abs(C.target-C.entry)||1,ot=Math.abs(C.stop-C.entry)||1,nt=(X-C.entry)*(M?1:-1),Y=T(nt/J,0,1),rt=T(-nt/ot,0,1);t.save(),t.fillStyle=pt(bt,.16),t.fillRect(V,gt,P-V,Math.max(1,Vt-gt)),t.fillStyle=pt(Ct,.16),t.fillRect(V,Dt,P-V,Math.max(1,Yt-Dt)),L&&P<Z&&(t.fillStyle="rgba(120, 123, 134, 0.07)",t.fillRect(P,gt,Z-P,Math.max(1,Vt-gt)),t.fillRect(P,Dt,Z-P,Math.max(1,Yt-Dt))),!L&&Math.abs(H-A)>=1&&(t.fillStyle=pt(nt>=0?bt:Ct,.16+.22*Math.max(Y,rt)),t.fillRect(V,Math.min(A,H),Z-V,Math.abs(H-A))),t.setLineDash([5,4]),t.lineWidth=T(Number(I.lineWidth)||1,.5,8);let yt=(j,Q)=>{t.strokeStyle=Q,t.beginPath(),t.moveTo(V,Math.round(j)+.5),t.lineTo(Z,Math.round(j)+.5),t.stroke()};yt($,bt),yt(D,Ct),yt(A,oe),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let kt=j=>`${((j-C.entry)/C.entry*100).toFixed(2)}%`,q=j=>_t(2).format(Math.abs(j)),G=n.layout.plotRight-n.layout.plotLeft-12;for(let[j,Q,Lt]of[["Target",C.target,bt],["Stop",C.stop,Ct]]){let dt=r(Q),Tt=R(Q),Xt=`${j} ${this.priceLabel(Q)} (${kt(Q)}) ${Tt>=0?"+":"-"}${q(Tt)}`;t.measureText(Xt).width>G&&(Xt=`${j} ${this.priceLabel(Q)} (${kt(Q)})`),t.measureText(Xt).width>G&&(Xt=`${j} ${this.priceLabel(Q)}`);let Nn=Math.min(G+4,t.measureText(Xt).width+10),In=Math.max(n.layout.plotLeft+2,Z-Nn);t.fillStyle="rgba(19, 23, 34, 0.9)",t.fillRect(In,dt-8,Nn,16),t.fillStyle=Lt,t.fillText(Xt,In+5,dt)}let K=T(Math.round(Number(I.qtyPrecision)||0),0,6),ut=_t(K).format(k),se=`${M?"Long":"Short"} \xB7 Qty ${ut} \xB7 1:${S.toFixed(2)}`,ae=L?R(L.price):null,Tn=L?L.hit==="target"?bt:Ct:N>=0?bt:Ct,Ti=L?`${L.hit==="target"?"TP":"SL"} hit \xB7 ${ae>=0?"+":"-"}${q(ae)} (${kt(L.price)})`:`${N>=0?"+":"-"}${q(N)} (${kt(Number.isFinite(this.lastPrice)?this.lastPrice:C.entry)})`;t.textAlign="left";let jt=Math.min(gt,Dt),Qe=Math.max(Vt,Yt);if(Dn){let j=C.entry?(X-C.entry)/C.entry*100*(M?1:-1):0,Q=`${j>=0?"+":""}${j.toFixed(2)}%`;t.font="600 10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let Lt=t.measureText(Q).width+11,dt=T(V+6,n.layout.plotLeft+2,n.layout.plotRight-Lt-2),Tt=jt+13;t.fillStyle="rgba(19, 23, 34, 0.9)",t.fillRect(dt,Tt-7,Lt,14),t.fillStyle=j>=0?bt:Ct,t.fillText(Q,dt+5,Tt),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif"}if(L){let j=r(L.price),Q=L.hit==="target"?bt:Ct;t.strokeStyle=Q,t.lineWidth=1,t.setLineDash([2,3]),t.beginPath(),t.moveTo(Math.round(F)+.5,jt),t.lineTo(Math.round(F)+.5,Qe),t.stroke(),t.setLineDash([]),t.beginPath(),t.arc(F,j,3.6,0,Math.PI*2),t.fillStyle=Q,t.fill();let Lt=L.hit==="target"?"TP":"SL";t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif";let dt=t.measureText(Lt).width+8,Tt=T(F+6,n.layout.plotLeft+2,n.layout.plotRight-dt-2);t.fillStyle="rgba(19, 23, 34, 0.92)",t.fillRect(Tt,j-7,dt,14),t.font="9px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle",t.fillStyle=Q,t.fillText(Lt,Tt+4,j),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.fillStyle=this.ui.strong}if(o){let j=jt+24,Q=Math.max(j+14,Qe-10);t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect(V-1.5,j,4,Q-j),t.fillRect(Z-2.5,j,4,Q-j),t.fillStyle=this.ui.strong;for(let Lt of Z-V<130?[]:[C.target,C.entry,C.stop]){let dt=r(Lt);dt<jt-1||dt>Qe+1||(t.beginPath(),t.arc(V+11,dt,3.4,0,Math.PI*2),t.fill())}}t.restore();return}if(e.type==="frvp"){let x=this.volumeProfile(e);if(!x)return;let C=this.frvpSettings(e),M=Math.min(d,f),k=Math.max(d,f),S=Math.max(24,k-M),N=Math.max(8,S*(T(Number(C.width)||100,5,100)/100)),R=C.placement==="left",I=n.layout.candleRect;if(t.save(),t.fillStyle="rgba(41, 98, 255, 0.07)",t.fillRect(M,I.y,S,I.h),C.showValueArea){let D=r(x.vah),$=r(x.val);t.fillStyle=pt(C.vaColor,.1),t.fillRect(M,Math.min(D,$),S,Math.abs($-D))}let L=Math.max(1,I.h/x.bins);for(let D=0;D<x.bins;D++){let $=x.totals[D];if(!$)continue;let O=r(x.min+(D+1)*x.step),U=$/x.peak*N*.92;t.fillStyle=D===x.poc&&C.showPoc?pt(C.pocColor,.8):pt(C.profileColor,.42),t.fillRect(R?M:k-U,O,U,Math.max(1,L-.6))}t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let A=[];C.showValueArea&&A.push(["VAH",x.vah,C.vaColor,!0],["VAL",x.val,C.vaColor,!0]),C.showPoc&&A.push(["POC",x.pocPrice,C.pocColor,!1]);for(let[D,$,O,U]of A){let it=r($);if(t.strokeStyle=O,t.setLineDash(U?[3,3]:[]),t.lineWidth=D==="POC"?1.4:1,t.beginPath(),t.moveTo(M,Math.round(it)+.5),t.lineTo(k,Math.round(it)+.5),t.stroke(),t.setLineDash([]),!C.showLabels)continue;let Mt=`${D} ${this.priceLabel($)}`,V=Math.min(n.layout.plotRight-n.layout.plotLeft-6,t.measureText(Mt).width+8),Z=Math.max(n.layout.plotLeft+2,Math.min(M,n.layout.plotRight-V));t.fillStyle="rgba(19, 23, 34, 0.88)",t.fillRect(Z,it-8,V,16),t.fillStyle=O,t.fillText(Mt,Z+V-4,it)}C.showValues&&(t.fillStyle=this.ui.base,t.textAlign=R?"left":"right",t.fillText(_t(0).format(x.total),R?M+4:k-4,I.y+10),t.textAlign="right"),o&&(t.fillStyle="rgba(223, 228, 238, 0.3)",t.fillRect(M-1.5,I.y,4,I.h),t.fillRect(k-2.5,I.y,4,I.h)),t.restore();return}let g=Math.min(d,f),y=Math.max(d,f),b=Math.min(h,v),w=Math.max(h,v);if(e.type==="rect"){t.fillRect(g,b,y-g,w-b),t.setLineDash(l.dash),t.strokeRect(g,b,y-g,w-b),t.setLineDash([]),o&&this.drawCornerHandles(t,g,b,y,w,u);return}if(e.type==="fib"){t.fillRect(g,b,y-g,w-b),t.setLineDash(l.dash),t.strokeRect(g,b,y-g,w-b),t.setLineDash([]),t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="right",t.textBaseline="middle";let x=(e.settings||{}).showLabels!==!1;for(let C of this.fibLevels(e)){let M=e.p1.price+(m.price-e.p1.price)*C,k=r(M);t.strokeStyle=C===0||C===1?c:pt(l.color,.7),t.lineWidth=C===0||C===1?l.width:1,t.beginPath(),t.moveTo(g,k),t.lineTo(y,k),t.stroke(),x&&(t.fillStyle=this.ui.strong,t.fillText(`${C.toFixed(3).replace(/0+$/,"").replace(/\.$/,"")}  ${this.priceLabel(M)}`,y-4,k-7))}o&&this.drawCornerHandles(t,g,b,y,w,u)}}drawCornerHandles(t,e,n,o,a,r){t.save(),t.fillStyle=r,t.strokeStyle=this.options.background,t.lineWidth=1;for(let[l,c]of[[e,n],[o,n],[e,a],[o,a]])t.beginPath(),t.rect(l-3.5,c-3.5,7,7),t.fill(),t.stroke();t.restore()}volumeProfile(t){if(!this.count)return null;let e=t.p2||t.p1,n=this.anchorIndex(t.p1),o=this.anchorIndex(e),a=Math.round(Math.min(n,o)),r=Math.round(Math.max(n,o)),l=T(a,0,this.count-1),c=T(r,0,this.count-1);if(c-l<1)return null;let u=t.settings||{},d=T(Math.round(Number(u.rows)||24),4,200),h=T(Number(u.valueArea)||70,10,95)/100,m=`${l}|${c}|${this.count}|${d}|${h}`,f=this.profileCache.get(t);if(f&&f.key===m)return f.profile;let v=1/0,g=-1/0;for(let R=l;R<=c;R++)this.low[R]<v&&(v=this.low[R]),this.high[R]>g&&(g=this.high[R]);if(!(g>v))return null;let y=(g-v)/d,b=new Array(d).fill(0);for(let R=l;R<=c;R++){let I=this.volume[R]||0;if(!(I>0))continue;let L=T(Math.floor((this.low[R]-v)/y),0,d-1),A=T(Math.floor((this.high[R]-v)/y),0,d-1),D=I/(A-L+1);for(let $=L;$<=A;$++)b[$]+=D}let w=Math.max(...b);if(!(w>0))return null;let x=b.indexOf(w),C=b.reduce((R,I)=>R+I,0),M=x,k=x,S=b[x];for(;S<C*h&&(M>0||k<d-1);){let R=M>0?b[M-1]:-1,I=k<d-1?b[k+1]:-1;I>=R?(k+=1,S+=Math.max(I,0)):(M-=1,S+=Math.max(R,0))}let N={min:v,max:g,step:y,bins:d,totals:b,peak:w,total:C,poc:x,pocPrice:v+(x+.5)*y,vah:v+(k+1)*y,val:v+M*y};return this.profileCache.set(t,{key:m,profile:N}),N}axisTag(t,e,n,o,a){t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let r=Math.min(e.layout.padRight-2,Math.max(42,t.measureText(o).width+12));t.fillStyle=a,t.fillRect(e.layout.plotRight+1,n-9,r,18),t.fillStyle="#131722",t.textAlign="center",t.textBaseline="middle",t.fillText(o,e.layout.plotRight+1+r/2,n)}pointFromPixel(t,e){let n=this.geom;if(!n)return null;let o=n.offset+(t-n.layout.plotLeft)/n.layout.usableWidth*n.count-.5,a=T(o,-20,this.count+20);return{index:a,time:this.timeAt(a),price:n.toPrice(e)}}barStepMs(){if(this.barStepCache)return this.barStepCache;let t=[],e=Math.max(1,this.count-60);for(let n=e;n<this.count;n++){let o=this.times[n]-this.times[n-1];o>0&&t.push(o)}return t.sort((n,o)=>n-o),this.barStepCache=t.length?t[Math.floor(t.length/2)]:6e4,this.barStepCache}indexForTime(t){if(!this.count||!Number.isFinite(t))return null;let e=this.barStepMs(),n=this.times[0],o=this.times[this.count-1];if(t<n)return(t-n)/e;if(t>o)return this.count-1+(t-o)/e;let a=0,r=this.count-1,l=0;for(;a<=r;){let d=a+r>>1;this.times[d]<=t?(l=d,a=d+1):r=d-1}let c=Math.min(this.count-1,l+1),u=this.times[c]-this.times[l];return l+(u>0?T((t-this.times[l])/u,0,1):0)}anchorIndex(t){if(!t)return 0;if(Number.isFinite(t.time)){let e=this.indexForTime(t.time);if(e!==null)return e}return Number.isFinite(t.index)?t.index:0}timeAt(t){if(!this.count||!Number.isFinite(t))return null;let e=this.barStepMs();if(t<=0)return this.times[0]+t*e;if(t>=this.count-1)return this.times[this.count-1]+(t-(this.count-1))*e;let n=Math.floor(t),o=t-n;return this.times[n]+(this.times[n+1]-this.times[n])*o}syncDrawingAnchors(){if(this.count)for(let t of this.drawings){if(!t||!t.p1)continue;for(let n of[t.p1,t.p2])if(!(!n||typeof n!="object"))if(Number.isFinite(n.time)){let o=this.indexForTime(n.time);o!==null&&(n.index=o)}else Number.isFinite(n.index)&&n.index>=0&&n.index<this.count&&(n.time=this.times[Math.round(n.index)]);if(!zi.has(t.type))continue;let e=this.positionLevels(t);e&&(t.p2?Number.isFinite(t.p2.time)||(t.p2.time=this.timeAt(Number.isFinite(t.p2.index)?t.p2.index:t.p1.index+ht)):t.p2={index:t.p1.index+ht,time:this.timeAt(t.p1.index+ht),price:e.stop},t.p2.index>t.p1.index||(t.p2.index=t.p1.index+1))}}hitTestDrawing(t,e){let n=this.geom;if(!n||!this.drawings.length)return null;for(let o=this.drawings.length-1;o>=0;o--){let a=this.drawings[o],r=n.xOf(this.anchorIndex(a.p1)),l=n.toY(a.p1.price),c=a.p2||a.p1,u=n.xOf(this.anchorIndex(c)),d=n.toY(c.price);if(a.type==="hline"){if(Math.abs(e-l)<=5)return a}else if(a.type==="trendline"||a.type==="measure"){if(Oi(t,e,r,l,u,d)<=6)return a}else if(a.type==="frvp"){let h=Math.min(r,u)-4,m=Math.max(r,u)+4,f=n.layout.candleRect;if(t>=h&&t<=m&&e>=f.y&&e<=f.y+f.h)return a}else if(a.type==="longpos"||a.type==="shortpos"){let h=this.positionLevels(a),m=h?Math.min(n.toY(h.target),n.toY(h.stop)):Math.min(l,d),f=h?Math.max(n.toY(h.target),n.toY(h.stop)):Math.max(l,d),v=this.positionBounds(a,n),g=n.layout.plotLeft,y=n.layout.plotRight,b=Math.max(6,Math.min(v.right-v.left,240)),w=Math.min(Math.max(v.left,g),y-6),x=Math.min(Math.max(v.right,g+6),y);if(v.right<g?(w=g+1,x=Math.min(y,w+b)):v.left>y&&(x=y-1,w=Math.max(g,x-b)),t>=w-9&&t<=x+9&&e>=m-4&&e<=f+4)return a}else{let h=Math.min(r,u)-4,m=Math.max(r,u)+4,f=Math.min(l,d)-4,v=Math.max(l,d)+4;if(t>=h&&t<=m&&e>=f&&e<=v)return a}}return null}finalizeDrawing(){let t=this.pendingDrawing;if(this.pendingDrawing=null,!t)return;let e=t.p2||t.p1,n=this.geom,o=n&&Math.abs(n.xOf(e.index)-n.xOf(t.p1.index))>3?!0:Math.abs((e.price-t.p1.price)/(t.p1.price||1))>1e-6,a=t.type==="longpos"||t.type==="shortpos";if(!o&&!a){this.invalidateOverlay();return}if(a){let r=t.type==="longpos",l=t.p1.price,c=r?l-e.price:e.price-l,u=n?n.extent.max-n.extent.min:0,d=c>u*.015?c:Math.max(u*.08,Math.abs(l)*1e-5),h=r?l-d:l+d;t.levels={entry:l,stop:h,target:r?l+d*2:l-d*2};let m=this.anchorIndex(t.p1),f=n?n.offset+n.count-1:m+ht,v=T(Math.min(m+ht,f-1),m+2,m+ht);t.p2={index:v,time:this.timeAt(v),price:h},t.settings={...Pn,...t.settings||{}},t.bars=Math.max(2,v-m)}this.drawings.push(t),this.selectedId=t.id,this.emitDrawings(),this.setTool("cursor"),this.invalidate()}newDrawing(t,e){return{id:`drawing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,type:t,p1:e,p2:{...e}}}positionLevels(t){if(t.levels&&Number.isFinite(t.levels.entry)&&Number.isFinite(t.levels.stop))return t.levels;let e=t.p1?.price,n=t.p2?.price;if(!Number.isFinite(e)||!Number.isFinite(n)||e===n)return null;let o=t.type==="longpos",a=Math.abs(e-n);return{entry:e,stop:n,target:o?e+a*2:e-a*2}}positionBounds(t,e){let n=this.anchorIndex(t.p1),o=t.p2?this.anchorIndex(t.p2):n+ht,a=o>n?o:n+1,r=e.xOf(n),l=e.xOf(a);return{startIndex:n,endIndex:a,left:r,right:Math.max(l,r+8)}}positionSettings(t){return{...Pn,...t?.settings||{}}}positionOutcome(t,e=this.positionLevels(t)){if(!e||!this.count)return null;let n=this.anchorIndex(t.p1),o=t.p2?this.anchorIndex(t.p2):n+ht,a=Math.floor(n),r=Math.floor(o),l,c;if(r===a&&a>=0&&a<this.count)l=a,c=a;else if(l=Math.max(0,a+1),c=Math.min(this.count-1,r),c<l)return null;let u=t.type==="longpos",d=`${l}|${c}|${this.count}|${e.entry}|${e.stop}|${e.target}|${this.high[c]}|${this.low[c]}`,h=this.outcomeCache.get(t);if(h&&h.key===d)return h.outcome;let m=null;for(let f=l;f<=c;f++)if(u){if(this.low[f]<=e.stop){m={hit:"stop",index:f,price:e.stop};break}if(this.high[f]>=e.target){m={hit:"target",index:f,price:e.target};break}}else{if(this.high[f]>=e.stop){m={hit:"stop",index:f,price:e.stop};break}if(this.low[f]<=e.target){m={hit:"target",index:f,price:e.target};break}}return this.outcomeCache.set(t,{key:d,outcome:m}),m}positionMetrics(t){let e=this.positionLevels(t);if(!e)return null;let n=this.positionSettings(t),o=t.type==="longpos",a=Math.abs(e.entry-e.stop),r=Math.max(0,Number(n.accountSize)||0)*(Math.max(0,Number(n.riskPercent)||0)/100),l=Math.max(1e-12,Number(n.lotSize)||1),c=a>0?Math.floor(r/a/l)*l:0,u=f=>(o?f-e.entry:e.entry-f)*c,d=a>0?Math.abs(e.target-e.entry)/a:0,h=Number.isFinite(this.lastPrice)?this.lastPrice:e.entry,m=this.positionOutcome(t,e);return{levels:e,settings:n,long:o,qty:c,rr:d,pnlAt:u,pnl:u(h),riskMoney:r,outcome:m}}frvpSettings(t){let e=t?.settings||{},n={rows:24,valueArea:70,placement:"right",width:100,showPoc:!0,showValueArea:!0,showLabels:!0,showValues:!1,profileColor:"#4c9aff",pocColor:"#f0b90b",vaColor:"#8b93a7",...e};return e.showLabels===void 0&&e.showLevels!==void 0&&(n.showLabels=e.showLevels!==!1),n}fibLevels(t){let e=t?.settings?.levels;if(Array.isArray(e)){let n=e.map(Number).filter(o=>Number.isFinite(o)&&o>=0&&o<=1);if(n.length)return[...new Set(n)].sort((o,a)=>o-a)}return Ri}getDrawing(t){return this.drawings.find(e=>e.id===t)||null}updateDrawing(t,e={}){let n=this.getDrawing(t);if(!n)return;let o=n.type==="longpos";if(e.settings&&(n.settings={...n.settings||{},...e.settings}),e.points&&typeof e.points=="object")for(let a of["p1","p2"]){let r=e.points[a];if(!r||!n[a])continue;let l=Number(r.price),c=Number(r.index);n[a]={...n[a],...Number.isFinite(l)?{price:l}:{},...Number.isFinite(c)?{index:c}:{}}}if(e.levels){let r={...this.positionLevels(n)||{entry:0,stop:0,target:0}};for(let l of["entry","stop","target"]){let c=Number(e.levels[l]);Number.isFinite(c)&&(r[l]=c)}o?(r.stop>=r.entry&&(r.stop=r.entry-Math.abs(r.entry-r.stop||r.entry*1e-4)),r.target<=r.entry&&(r.target=r.entry+Math.abs(r.target-r.entry||r.entry*2e-4))):(r.stop<=r.entry&&(r.stop=r.entry+Math.abs(r.stop-r.entry||r.entry*1e-4)),r.target>=r.entry&&(r.target=r.entry-Math.abs(r.entry-r.target||r.entry*2e-4))),n.levels=r,n.p1={...n.p1,price:r.entry},n.p2={...n.p2||n.p1,price:r.stop},Number.isFinite(n.p2.time)||(n.p2.time=this.timeAt(this.anchorIndex(n.p1)+ht))}this.emitDrawings(),this.invalidate()}beginDrawingDrag(t,e){let n=this.geom;if(!n)return null;if(t.locked)return{drawingId:t.id,handle:"locked",originX:e.x,originY:e.y,start:this.pointFromPixel(e.x,e.y),origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="frvp"){let c=t.p2||t.p1,u=this.anchorIndex(t.p1),d=this.anchorIndex(c),h=n.xOf(Math.min(u,d)),m=n.xOf(Math.max(u,d));return e.x<h-9||e.x>m+9?null:{drawingId:t.id,handle:e.x<=h+7?"left":e.x>=m-7?"right":"body",originX:e.x,originY:e.y,originIndex:Math.min(u,d),originEnd:Math.max(u,d),origin:null,moved:!1}}if(t.type!=="longpos"&&t.type!=="shortpos"){let c=this.pointFromPixel(e.x,e.y);if(!c)return null;let u={drawingId:t.id,handle:"body",originX:e.x,originY:e.y,start:c,origin:{p1:{...t.p1},p2:t.p2?{...t.p2}:null},moved:!1};if(t.type==="hline")return u.handle="price",u;let d=t.p2||t.p1,h=n.xOf(t.p1.index),m=n.toY(t.p1.price),f=n.xOf(d.index),v=n.toY(d.price),g=(y,b)=>Math.hypot(e.x-y,e.y-b)<=13;return t.type==="trendline"||t.type==="measure"?(g(h,m)?u.handle="p1":g(f,v)&&(u.handle="p2"),u):((t.type==="rect"||t.type==="fib")&&(g(h,m)?u.handle="p1":g(f,v)?u.handle="p2":g(f,m)?u.handle="ne":g(h,v)&&(u.handle="sw")),u)}let o=this.positionLevels(t);if(!o)return null;let a=this.positionBounds(t,n);if(e.x<a.left-9||e.x>a.right+9)return null;let r=c=>Math.abs(n.toY(c)-e.y)<=7,l=e.x<=a.left+7?"left":e.x>=a.right-7?"right":r(o.target)?"target":r(o.stop)?"stop":r(o.entry)?"entry":"body";return{drawingId:t.id,handle:l,originX:e.x,originY:e.y,originIndex:this.anchorIndex(t.p1),originEnd:a.endIndex,origin:{...o},moved:!1}}dragDrawing(t,e){let n=this.dragging,o=this.getDrawing(n.drawingId);if(!o){this.dragging=null;return}if(o.locked)return;if(o.type==="frvp"){let y=t.x-n.originX;Math.abs(y)>2&&(n.moved=!0);let b=y/Math.max(1e-4,e.barWidth),w=2,x=n.originIndex,C=n.originEnd;n.handle==="body"?(x+=b,C+=b):n.handle==="left"?x=Math.min(x+b,C-w):n.handle==="right"&&(C=Math.max(C+b,x+w)),x=T(x,0,this.count-1),C=T(C,x+w,this.count-1),o.p1={...o.p1,index:x,time:this.timeAt(x)},o.p2={...o.p2||o.p1,index:C,time:this.timeAt(C)},this.invalidate();return}if(o.type!=="longpos"&&o.type!=="shortpos"){let y=n.origin;if(!y){this.dragging=null;return}let b=this.pointFromPixel(t.x,t.y);if(!b)return;let w=t.x-n.originX,x=t.y-n.originY;(Math.abs(w)>3||Math.abs(x)>3)&&(n.moved=!0);let C=b.index-n.start.index,M=b.price-n.start.price,k={...y.p1},S=y.p2?{...y.p2}:null;n.handle==="body"||n.handle==="price"?(n.handle==="body"&&(k.index+=C,S&&(S.index+=C)),k.price+=M,S&&(S.price+=M)):n.handle==="p1"?(k.index+=C,k.price+=M):n.handle==="p2"&&S?(S.index+=C,S.price+=M):n.handle==="ne"&&S?(S.index+=C,k.price+=M):n.handle==="sw"&&S&&(k.index+=C,S.price+=M);let N=this.count+60;o.p1={...o.p1,index:T(k.index,-20,N),price:k.price},o.p2&&S&&(o.p2={...o.p2,index:T(S.index,-20,N),price:S.price}),this.invalidate();return}if(!this.positionLevels(o)){this.dragging=null;return}let r=t.x-n.originX,l=t.y-n.originY;(Math.abs(r)>2||Math.abs(l)>2)&&(n.moved=!0);let c={...n.origin};if(!(n.handle==="left"||n.handle==="right")){let y=e.toPrice(t.y)-e.toPrice(n.originY);n.handle==="body"?(c.entry+=y,c.target+=y,c.stop+=y):c[n.handle]+=y}o.type==="longpos"?(c.stop=Math.min(c.stop,c.entry-Math.abs(c.entry)*1e-6),c.target=Math.max(c.target,c.entry+Math.abs(c.entry)*1e-6)):(c.stop=Math.max(c.stop,c.entry+Math.abs(c.entry)*1e-6),c.target=Math.min(c.target,c.entry-Math.abs(c.entry)*1e-6));let d=1,h=r/Math.max(1e-4,e.barWidth),m=n.originIndex??this.anchorIndex(o.p1),f=n.originEnd??m+ht;n.handle==="body"?(m+=h,f+=h):n.handle==="left"?m=Math.min(m+h,f-d):n.handle==="right"&&(f=Math.max(f+h,m+d));let v=T(m,-20,this.count+60),g=T(f,v+d,this.count+120);o.levels=c,o.p1={...o.p1,index:v,time:this.timeAt(v),price:c.entry},o.p2={...o.p2||o.p1,index:g,time:this.timeAt(g),price:c.stop},this.invalidate()}drawOverlay(){let t=this.octx;t.clearRect(0,0,this.width,this.height),!(!this.geom||!this.count)&&(this.drawLegend(t,this.geom),this.drawCrosshair(t,this.geom),this.pendingDrawing&&this.drawDrawingPreview(t,this.geom))}hoverIndex(t){if(!this.mouse.inside||this.mouse.x==null)return t.end-1;let e=T((this.mouse.x-t.layout.plotLeft)/t.layout.usableWidth,0,1);return T(Math.floor(t.offset+e*t.count),t.start,t.end-1)}drawLegend(t,e){this.legendHits=[];let n=this.mouse.inside&&this.mouse.y<e.layout.candleRect.y+e.layout.candleRect.h?this.hoverIndex(e):e.end-1;if(n<0)return;let o=n>0?this.close[n-1]:this.close[n],a=this.close[n]-o,r=o?a/o*100:0,l=a>=0?this.options.upColor:this.options.downColor;t.font="11px ui-sans-serif, system-ui, -apple-system, sans-serif",t.textAlign="left",t.textBaseline="middle";let c=e.layout.plotLeft+8,u=e.layout.plotRight-6,d=c,h=e.layout.candleRect.y+14,m=(x,C=this.ui.base,M=8)=>{let k=t.measureText(x).width;d>c&&d+k>u&&(d=c,h+=14),t.fillStyle=C,t.fillText(x,d,h),d+=k+M},f=e.layout.usableWidth<520;m(`${this.meta.symbol||""} \xB7 ${this.meta.intervalLabel||this.meta.interval||""}`,this.ui.strong,6),!f&&this.meta.exchange&&m(`\xB7 ${this.meta.exchange}`,this.ui.muted,10);let v=this.meta.interval==="1d"||this.meta.interval==="1wk"||this.meta.interval==="1mo"?this.formatCached("dayYear",this.times[n]):this.formatCached("full",this.times[n]);f||m(v,this.ui.base,12),m(`O ${this.priceLabel(this.open[n])}`,this.ui.strong),m(`H ${this.priceLabel(this.high[n])}`,this.ui.strong),m(`L ${this.priceLabel(this.low[n])}`,this.ui.strong),m(`C ${this.priceLabel(this.close[n])}`,l);let g=a>=0?"+":"";m(`${g}${this.priceLabel(a)} (${g}${r.toFixed(2)}%)`,l,12);let y=h+16,b=[],w=this.legendHitAt(this.mouse.x,this.mouse.y);for(let x of this.indicators){if(x.pane==="separate")continue;let C=e.layout.plotLeft+8,M=C;x.name&&(t.fillStyle=this.ui.strong,t.fillText(x.name,M,y),M+=t.measureText(x.name).width+10);for(let k of x.plots){if(k.type==="histogram")continue;let S=k.values[n],N=S==null?"\u2014":this.priceLabel(S);t.fillStyle=k.color,t.fillText(k.title,M,y),M+=t.measureText(k.title).width+5,t.fillStyle=this.ui.strong,t.fillText(N,M,y),M+=t.measureText(N).width+12}x.id&&(b.push({id:x.id,x:C-4,y:y-8,w:Math.max(48,M-C),h:15}),w&&w.id===x.id&&(t.strokeStyle="#2962ff",t.lineWidth=1,t.beginPath(),t.moveTo(C,Math.round(y)+5.5),t.lineTo(Math.max(C+12,M-6),Math.round(y)+5.5),t.stroke())),y+=15}for(let x=0;x<e.layout.separate.length;x++){let C=e.layout.separate[x],M=e.layout.separateRect[x],k=T(Number.isFinite(C.precision)?C.precision:2,0,8),S=M.x+8,N=M.y+11,R=S;C.name&&(t.fillStyle=this.ui.strong,t.fillText(C.name,S,N),S+=t.measureText(C.name).width+10);for(let I of C.plots){let L=I.values[n],A=L==null?"\u2014":this.priceLabel(L,k);t.fillStyle=I.color,t.fillText(I.title,S,N),S+=t.measureText(I.title).width+5,t.fillStyle=this.ui.strong,t.fillText(A,S,N),S+=t.measureText(A).width+12}C.id&&b.push({id:C.id,x:R-4,y:N-8,w:Math.max(48,S-R),h:15})}this.legendHits=b}legendHitAt(t,e){if(t==null||e==null||!this.legendHits.length)return null;for(let n of this.legendHits)if(t>=n.x&&t<=n.x+n.w&&e>=n.y&&e<=n.y+n.h)return n;return null}drawCrosshair(t,e){if(!this.mouse.inside||this.mouse.x==null||this.mouse.y==null)return;let{x:n,y:o}=this.mouse,{layout:a}=e;if(n<a.plotLeft||n>a.plotRight||o<a.padTop||o>this.lastPaneBottom(a))return;let r=this.hoverIndex(e),l=Math.round(e.xOf(r))+.5;t.save(),t.strokeStyle=xe.crosshair,t.globalAlpha=.7,t.setLineDash([4,4]),t.lineWidth=1,t.beginPath(),t.moveTo(l,a.padTop),t.lineTo(l,this.lastPaneBottom(a)),t.stroke(),t.beginPath(),t.moveTo(a.plotLeft,Math.round(o)+.5),t.lineTo(a.plotRight,Math.round(o)+.5),t.stroke(),t.setLineDash([]),t.globalAlpha=1;let c=this.isIntraday()||this.meta.interval==="1d"?this.formatCached("full",this.times[r]):this.formatCached("dayYear",this.times[r]);t.font="10px ui-sans-serif, system-ui, -apple-system, sans-serif";let u=t.measureText(c).width+14,d=T(l-u/2,a.plotLeft,a.plotRight-u);t.fillStyle=xe.badge,t.fillRect(d,this.height-a.padBottom+1,u,a.padBottom-2),t.fillStyle=this.ui.strong,t.textAlign="center",t.textBaseline="middle",t.fillText(c,d+u/2,this.height-a.padBottom/2);let h="";if(o<=a.candleRect.y+a.candleRect.h)h=this.priceLabel(e.toPrice(o));else if(a.volumeRect.h&&o<=a.volumeRect.y+a.volumeRect.h){let m=(a.volumeRect.y+a.volumeRect.h-o)/a.volumeRect.h;h=Bn(Math.max(0,m)*e.volumeMax)}else for(let m=0;m<a.separateRect.length;m++){let f=a.separateRect[m];if(o<f.y||o>f.y+f.h)continue;let v=a.separate[m],g=e.paneExtents?.[m]||this.paneExtent(v),y=this.axisScale(g,f.y,f.h),b=Number.isFinite(v.precision)?v.precision:2;h=this.priceLabel(y.toPrice(o),b);break}if(h){let m=Math.min(a.padRight-2,Math.max(44,t.measureText(h).width+12));t.fillStyle=xe.badge,t.fillRect(a.plotRight+1,o-9,m,18),t.fillStyle=this.ui.strong,t.textAlign="center",t.fillText(h,a.plotRight+1+m/2,o)}t.restore()}drawDrawingPreview(t,e){let n={...this.pendingDrawing,id:"preview"};t.save(),t.globalAlpha=.9,this.drawDrawing(t,n,e,!1),t.restore()}bindEvents(){this.canvas.addEventListener("pointerdown",t=>this.onPointerDown(t)),window.addEventListener("pointermove",t=>this.onPointerMove(t)),window.addEventListener("pointerup",t=>this.onPointerUp(t)),window.addEventListener("pointercancel",t=>this.onPointerUp(t)),this.canvas.addEventListener("wheel",t=>this.onWheel(t),{passive:!1}),this.canvas.addEventListener("dblclick",t=>{let e=this.geom,n=this.mousePoint(t);if(e&&n.x>e.layout.plotRight&&n.y>=e.layout.candleRect.y&&n.y<=e.layout.candleRect.y+e.layout.candleRect.h){this.resetPriceScale();return}this.resetView()}),this.canvas.addEventListener("pointerleave",()=>{this.panning||this.axisDrag||this.timeDrag||this.dragging||this.pendingDrawing||(this.mouse.inside=!1,this.invalidateOverlay())})}mousePoint(t){let e=this.canvas.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY-e.top}}onPointerDown(t){if(t.pointerType==="mouse"&&t.button!==0)return;let e=this.geom;if(!e)return;let n=this.mousePoint(t);if(this.stopMomentum(),t.pointerType==="touch"){if(t.preventDefault(),this.pointers.set(t.pointerId,n),this.pointers.size===2){this.beginPinch();return}if(this.pointers.size>2)return}else try{this.canvas.setPointerCapture?.(t.pointerId)}catch{}let{layout:o}=e;if(n.x>o.plotRight){if(n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){let l=this.manualScale||e.extent;this.axisDrag={pointerId:t.pointerId,startY:n.y,top:o.candleRect.y,startMin:l.min,startMax:l.max,anchor:e.toPrice(n.y)},this.canvas.style.cursor="ns-resize"}return}if(n.y>this.lastPaneBottom(o)){if(n.x<o.plotLeft)return;let{offset:l,count:c}=this.visible(),u=T((n.x-o.plotLeft)/Math.max(1,o.usableWidth),0,1);this.timeDrag={pointerId:t.pointerId,startX:n.x,startCount:c,anchor:l+u*c},this.canvas.style.cursor="ew-resize";return}if(n.x<o.plotLeft||n.y<o.padTop)return;if(this.tool==="eraser"){let l=this.hitTestDrawing(n.x,n.y);l&&!l.locked&&(this.drawings=this.drawings.filter(c=>c.id!==l.id),this.emitDrawings(),this.invalidate());return}if(Fi.has(this.tool)&&this.tool!=="eraser"){let l=this.pointFromPixel(n.x,n.y);if(!l)return;if(this.tool==="hline"){let c=this.newDrawing("hline",l);c.p2=null,this.drawings.push(c),this.emitDrawings(),this.setTool("cursor"),this.invalidate();return}this.pendingDrawing=this.newDrawing(this.tool,l),this.invalidateOverlay();return}let a=this.legendHitAt(n.x,n.y);if(a){this.onLegendClick?.(a.id);return}let r=this.hitTestDrawing(n.x,n.y);if(this.selectedId=r?r.id:null,r){this.dragging=this.beginDrawingDrag(r,n),this.invalidate();return}this.beginPan(t.pointerId,n)}beginPan(t,e){let n=this.geom;if(!n)return;let o=this.manualScale||n.extent,a=typeof performance<"u"?performance.now():Date.now();this.panning={pointerId:t,startX:e.x,startY:e.y,lastX:e.x,lastY:e.y,lastT:a,vx:0,vy:0,startOffset:this.view.offset,startMin:o.min,startMax:o.max,count:this.view.count,axisHeight:Math.max(1,n.layout.candleRect.h),plotsWidth:Math.max(1,n.layout.usableWidth)},this.canvas.style.cursor="grabbing"}startMomentum(){let t=this.panning;if(!t||Math.hypot(t.vx,t.vy)<.12)return;let e={vx:t.vx,vy:t.vy};this.momentum=e;let n=()=>{if(this.momentum!==e)return;let o=this.geom,{count:a}=this.visible(),r=o?Math.max(1,o.layout.usableWidth):t.plotsWidth,l=o?Math.max(1,o.layout.candleRect.h):t.axisHeight;this.view.offset=this.clampOffset(this.view.offset-e.vx*16/r*a,a);let c=this.manualScale||(o?o.extent:null),u=e.vy*16;if(c&&Math.abs(u)>.2){let d=u/l*(c.max-c.min);this.manualScale={min:c.min+d,max:c.max+d}}if(this.invalidate(),e.vx*=.92,e.vy*=.92,Math.abs(e.vx)<.02&&Math.abs(e.vy)<.02){this.momentum=null;return}this.raf(n)};this.raf(n)}stopMomentum(){this.momentum=null}onPointerMove(t){let e=this.mousePoint(t);if(t.pointerType==="touch"&&(this.pointers.has(t.pointerId)&&this.pointers.set(t.pointerId,e),this.pinch)){t.preventDefault(),this.updatePinch();return}this.mouse.x=e.x,this.mouse.y=e.y,this.mouse.inside=e.x>=0&&e.y>=0&&e.x<=this.width&&e.y<=this.height;let n=this.geom;if(this.axisDrag&&n){let o=this.axisDrag,a=e.y-o.startY,r=o.startMax-o.startMin,l=T((o.startY-o.top)/Math.max(1,n.layout.candleRect.h),0,1),c=Math.exp(T(a,-800,800)*.004),u=Math.max(r*c,Math.abs(r)*1e-4,1e-9);this.manualScale={min:o.anchor-(1-l)*u,max:o.anchor+l*u},this.invalidate();return}if(this.timeDrag&&n){let o=this.timeDrag,a=e.x-o.startX,r=Math.exp(T(a,-800,800)*.004),l=T(o.startCount/r,vt,Math.max(vt,this.count)),c=T((o.startX-n.layout.plotLeft)/Math.max(1,n.layout.usableWidth),0,1);this.view.count=l,this.view.offset=this.clampOffset(o.anchor-c*l,l),this.invalidate();return}if(this.dragging&&n){this.dragDrawing(e,n);return}if(this.pendingDrawing&&n){let o=this.pointFromPixel(e.x,e.y);o&&(this.pendingDrawing.p2=o),this.invalidateOverlay();return}if(this.panning&&n){let o=this.panning,a=e.x-o.startX,r=e.y-o.startY,l=typeof performance<"u"?performance.now():Date.now(),c=Math.max(1,l-o.lastT);o.vx=o.vx*.65+(e.x-o.lastX)/c*.35,o.vy=o.vy*.65+(e.y-o.lastY)/c*.35,o.lastX=e.x,o.lastY=e.y,o.lastT=l;let u=a/o.plotsWidth*o.count;if(this.view.offset=this.clampOffset(o.startOffset-u,o.count),Math.abs(r)>=1){let d=o.startMax-o.startMin,h=r/o.axisHeight*d;this.manualScale={min:o.startMin+h,max:o.startMax+h}}this.invalidate();return}if(n){let o=e.x>n.layout.plotRight&&e.y>=n.layout.candleRect.y&&e.y<=n.layout.candleRect.y+n.layout.candleRect.h,a=e.x>=n.layout.plotLeft&&e.y>this.lastPaneBottom(n.layout),r=this.tool==="cursor"&&!o&&!a&&this.hitTestDrawing(e.x,e.y);this.canvas.style.cursor=this.legendHitAt(e.x,e.y)?"pointer":o?"ns-resize":a?"ew-resize":r?"move":this.tool==="cursor"?"crosshair":"copy"}this.invalidateOverlay()}onPointerUp(t){if(t.pointerType==="touch"&&(this.pointers.delete(t.pointerId),this.pinch)){this.pinch=null;let e=[...this.pointers.entries()][0];if(e){this.beginPan(e[0],e[1]);return}}try{this.canvas.hasPointerCapture?.(t.pointerId)&&this.canvas.releasePointerCapture(t.pointerId)}catch{}if(this.axisDrag){this.axisDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.timeDrag){this.timeDrag=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy";return}if(this.pendingDrawing){this.finalizeDrawing();return}if(this.dragging){let e=this.dragging,n=this.getDrawing(e.drawingId);e.moved&&n&&(n.type==="longpos"||n.type==="shortpos")&&(n.p1={...n.p1,index:Math.round(n.p1.index)},n.p2&&(n.p2={...n.p2,index:Math.round(n.p2.index)}),n.levels&&(n.levels={...n.levels})),this.dragging=null,e.moved?this.emitDrawings():this.onDrawingClick?.(e.drawingId),this.invalidate();return}this.panning&&(this.startMomentum(),this.panning=null,this.canvas.style.cursor=this.tool==="cursor"?"crosshair":"copy")}beginPinch(){let t=[...this.pointers.values()];if(t.length<2)return;let e=this.geom;this.panning=null,this.axisDrag=null,this.timeDrag=null,this.dragging=null,this.pendingDrawing=null;let[n,o]=t,a={x:(n.x+o.x)/2,y:(n.y+o.y)/2},{offset:r,count:l}=this.visible(),c=this.manualScale||(e?e.extent:null),u=e?T((a.x-e.layout.plotLeft)/Math.max(1,e.layout.usableWidth),0,1):.5,d=e?T((a.y-e.layout.candleRect.y)/Math.max(1,e.layout.candleRect.h),0,1):.5;this.pinch={startDx:Math.max(1,Math.abs(n.x-o.x)),startDy:Math.max(1,Math.abs(n.y-o.y)),startCount:l,anchor:r+u*l,ratio:u,startScale:c?{min:c.min,max:c.max}:null,priceRatio:d,priceAnchor:c?c.max-d*(c.max-c.min):null}}updatePinch(){let t=[...this.pointers.values()];if(t.length<2||!this.pinch)return;let[e,n]=t,o=Math.max(1,Math.abs(e.x-n.x)),a=Math.max(1,Math.abs(e.y-n.y)),r=this.pinch,l=this.count,c=this.geom,u={x:(e.x+n.x)/2,y:(e.y+n.y)/2},d=c?T((u.x-c.layout.plotLeft)/Math.max(1,c.layout.usableWidth),0,1):r.ratio;if(l){let h=T(r.startCount*(r.startDx/o),vt,l);this.view.count=h,this.view.offset=this.clampOffset(r.anchor-d*h,h)}if(r.startScale&&Number.isFinite(r.priceAnchor)&&c){let h=r.startScale.max-r.startScale.min,m=Math.max(h*(r.startDy/a),Math.abs(h)*1e-4,1e-9),f=T((u.y-c.layout.candleRect.y)/Math.max(1,c.layout.candleRect.h),0,1);this.manualScale={min:r.priceAnchor-(1-f)*m,max:r.priceAnchor+f*m}}this.invalidate()}onWheel(t){let e=this.geom;if(!e)return;let n=this.mousePoint(t),{layout:o}=e;if(t.shiftKey&&n.x>=o.plotLeft&&n.x<=o.plotRight&&n.y>=o.candleRect.y&&n.y<=o.candleRect.y+o.candleRect.h){t.preventDefault();let f=this.manualScale||e.extent,v=f.max-f.min,g=T((n.y-o.candleRect.y)/Math.max(1,o.candleRect.h),0,1),y=f.max-g*v,b=t.deltaMode===1?t.deltaY*16:t.deltaY||t.deltaX,w=Math.exp(b*.0016),x=Math.max(v*w,Math.abs(v)*1e-4,1e-9);this.manualScale={min:y-(1-g)*x,max:y+g*x},this.invalidate();return}if(n.x>o.plotRight){if(n.y<o.candleRect.y||n.y>o.candleRect.y+o.candleRect.h)return;t.preventDefault();let f=this.manualScale||e.extent,v=f.max-f.min,g=(f.min+f.max)/2,y=t.deltaMode===1?t.deltaY*16:t.deltaY,b=Math.exp(y*.0016),w=Math.max(v*b,Math.abs(v)*1e-4,1e-9);this.manualScale={min:g-w/2,max:g+w/2},this.invalidate();return}if(n.x<o.plotLeft)return;t.preventDefault();let a=this.count,{offset:r,count:l}=this.visible(),c=t.deltaMode===1?t.deltaY*16:t.deltaY,u=Math.exp(c*.0016),d=T(l*u,vt,a),h=T((n.x-e.layout.plotLeft)/e.layout.usableWidth,0,1),m=r+h*l;this.view.count=d,this.view.offset=this.clampOffset(m-h*d,d),this.invalidate()}zoomBy(t){let e=this.count;if(!e)return;let{offset:n,count:o}=this.visible(),a=n+o/2,r=T(o*t,vt,e);this.view.count=r,this.view.offset=this.clampOffset(a-r/2,r),this.invalidate()}scrollBy(t){if(!this.count)return;let{offset:n,count:o}=this.visible(),a=Math.max(1,Math.round(o*.25));this.view.offset=this.clampOffset(n+t*a,o),this.invalidate()}snapshot(){return this.canvas.toDataURL("image/png")}};var Le={};Ii(Le,{add:()=>Gi,adx:()=>rn,atr:()=>ke,bbands:()=>Ui,change:()=>Wi,crossover:()=>qi,crossunder:()=>Zi,donchian:()=>Xi,ema:()=>qt,highest:()=>on,last:()=>to,lowest:()=>sn,macd:()=>nn,multiply:()=>Ji,obv:()=>ji,rma:()=>Nt,roc:()=>Hi,rsi:()=>en,scale:()=>Qi,sma:()=>It,stdev:()=>On,stochastic:()=>an,subtract:()=>Ki,supertrend:()=>_i,trueRange:()=>Un,vwap:()=>Vi,wma:()=>Yi});function It(i,t){let e=new Array(i.length).fill(null),n=[],o=0;for(let a=0;a<i.length;a++){let r=i[a];if(r==null||!Number.isFinite(r)){n.length=0,o=0;continue}n.push(r),o+=r,n.length>t&&(o-=n.shift()),n.length===t&&(e[a]=o/t)}return e}function qt(i,t){let e=new Array(i.length).fill(null),n=2/(t+1),o=[],a=null;for(let r=0;r<i.length;r++){let l=i[r];if(!(l==null||!Number.isFinite(l))){if(a==null){o.push(l),o.length===t&&(a=o.reduce((c,u)=>c+u,0)/t,e[r]=a);continue}a=l*n+a*(1-n),e[r]=a}}return e}function Nt(i,t){let e=new Array(i.length).fill(null),n=1/t,o=[],a=null;for(let r=0;r<i.length;r++){let l=i[r];if(!(l==null||!Number.isFinite(l))){if(a==null){o.push(l),o.length===t&&(a=o.reduce((c,u)=>c+u,0)/t,e[r]=a);continue}a=l*n+a*(1-n),e[r]=a}}return e}function en(i,t=14){let e=new Array(i.length).fill(null),n=new Array(i.length).fill(null);for(let r=1;r<i.length;r++){let l=i[r-1],c=i[r];if(l==null||c==null)continue;let u=c-l;e[r]=Math.max(u,0),n[r]=Math.max(-u,0)}let o=Nt(e,t),a=Nt(n,t);return o.map((r,l)=>{let c=a[l];return r==null||c==null?null:c===0?100:100-100/(1+r/c)})}function On(i,t,e=!0){let n=new Array(i.length).fill(null),o=[],a=0,r=0;for(let l=0;l<i.length;l++){let c=i[l];if(c==null||!Number.isFinite(c)){o.length=0,a=0,r=0;continue}if(o.push(c),a+=c,r+=c*c,o.length>t){let u=o.shift();a-=u,r-=u*u}if(o.length===t){let u=a/t,d=r/t-u*u,h=e?t:t-1,m=d*(t/h);n[l]=Math.sqrt(Math.max(m,0))}}return n}function Ui(i,t=20,e=2){let n=It(i,t),o=On(i,t);return{basis:n,upper:n.map((a,r)=>a==null?null:a+e*o[r]),lower:n.map((a,r)=>a==null?null:a-e*o[r])}}function nn(i,t=12,e=26,n=9){let o=qt(i,t),a=qt(i,e),r=o.map((u,d)=>u==null||a[d]==null?null:u-a[d]),l=qt(r,n),c=r.map((u,d)=>u==null||l[d]==null?null:u-l[d]);return{line:r,signal:l,histogram:c}}function Un(i,t,e){let n=new Array(e.length).fill(null);for(let o=0;o<e.length;o++)if(!(i[o]==null||t[o]==null||e[o]==null)){if(o===0||e[o-1]==null){n[o]=i[o]-t[o];continue}n[o]=Math.max(i[o]-t[o],Math.abs(i[o]-e[o-1]),Math.abs(t[o]-e[o-1]))}return n}function ke(i,t,e,n=14){return Nt(Un(i,t,e),n)}function on(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let a=i[o];if(a==null){n=[];continue}n.push(a),n.length>t&&n.shift(),e[o]=Math.max(...n)}return e}function sn(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let a=i[o];if(a==null){n=[];continue}n.push(a),n.length>t&&n.shift(),e[o]=Math.min(...n)}return e}function Wi(i,t=1){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null?null:e-o})}function Hi(i,t=9){return i.map((e,n)=>{let o=i[n-t];return e==null||o==null||o===0?null:(e-o)/o*100})}function Vi(i,t,e,n){let o=new Array(e.length).fill(null),a=0,r=0;for(let l=0;l<e.length;l++){if(i[l]==null||t[l]==null||e[l]==null)continue;let c=(i[l]+t[l]+e[l])/3;a+=c*(n[l]||0),r+=n[l]||0,r>0&&(o[l]=a/r)}return o}function an(i,t,e,n=14,o=3,a=3){let r=on(i,n),l=sn(t,n),c=e.map((h,m)=>{if(h==null||r[m]==null||l[m]==null)return null;let f=r[m]-l[m];return f===0?50:(h-l[m])/f*100}),u=It(c,o),d=It(u,a);return{k:u,d}}function Yi(i,t){let e=new Array(i.length).fill(null),n=[];for(let o=0;o<i.length;o++){let a=i[o];if(a==null||!Number.isFinite(a)){n.length=0;continue}if(n.push(a),n.length>t&&n.shift(),n.length===t){let r=0,l=0;for(let c=0;c<t;c++)r+=n[c]*(c+1),l+=c+1;e[o]=r/l}}return e}function ji(i,t){let e=new Array(i.length).fill(null),n=0;for(let o=0;o<i.length;o++)if(i[o]!=null){if(o>0&&i[o-1]!=null){let a=i[o]-i[o-1];a>0?n+=t[o]||0:a<0&&(n-=t[o]||0)}e[o]=n}return e}function rn(i,t,e,n=14){let o=e.length,a=new Array(o).fill(null),r=new Array(o).fill(null),l=new Array(o).fill(null);for(let g=1;g<o;g++){if(i[g]==null||t[g]==null||e[g]==null)continue;let y=i[g]-i[g-1],b=t[g-1]-t[g];a[g]=y>b&&y>0?y:0,r[g]=b>y&&b>0?b:0,l[g]=Math.max(i[g]-t[g],Math.abs(i[g]-e[g-1]),Math.abs(t[g]-e[g-1]))}let c=Nt(l,n),u=Nt(a,n),d=Nt(r,n),h=(g,y)=>g==null||c[y]==null||c[y]===0?null:100*g/c[y],m=u.map((g,y)=>h(g,y)),f=d.map((g,y)=>h(g,y)),v=m.map((g,y)=>{let b=f[y];return g==null||b==null||g+b===0?null:100*Math.abs(g-b)/(g+b)});return{adx:Nt(v,n),plusDI:m,minusDI:f}}function Xi(i,t,e=20){let n=on(i,e),o=sn(t,e),a=n.map((r,l)=>r==null||o[l]==null?null:(r+o[l])/2);return{upper:n,middle:a,lower:o}}function _i(i,t,e,n=3,o=10){let a=e.length,r=ke(i,t,e,o),l=new Array(a).fill(null),c=new Array(a).fill(null),u=new Array(a).fill(null),d=new Array(a).fill(null);for(let h=0;h<a;h++){if(r[h]==null||i[h]==null||t[h]==null||e[h]==null)continue;let m=(i[h]+t[h])/2,f=m+n*r[h],v=m-n*r[h];h===0||l[h-1]==null||c[h-1]==null?(l[h]=f,c[h]=v,d[h]=1):(l[h]=f<l[h-1]||e[h-1]>l[h-1]?f:l[h-1],c[h]=v>c[h-1]||e[h-1]<c[h-1]?v:c[h-1],e[h]>l[h-1]?d[h]=1:e[h]<c[h-1]?d[h]=-1:d[h]=d[h-1]??1),u[h]=d[h]===1?c[h]:l[h]}return{line:u,upper:l,lower:c,direction:d}}function qi(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],a=t[n-1],r=t[n];return e==null||o==null||a==null||r==null?!1:o<=a&&e>r})}function Zi(i,t){return i.map((e,n)=>{if(n===0)return!1;let o=i[n-1],a=t[n-1],r=t[n];return e==null||o==null||a==null||r==null?!1:o>=a&&e<r})}function Gi(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e+t[n])}function Ki(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e-t[n])}function Ji(i,t){return i.map((e,n)=>e==null||t[n]==null?null:e*t[n])}function Qi(i,t){return i.map(e=>e==null?null:e*t)}function to(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}var Wn=["#4c9aff","#f2c14e","#a78bfa","#22c3e6","#ff9f43","#26a69a","#ef5350"];function eo(i){if(!Array.isArray(i)&&!ArrayBuffer.isView(i))throw new Error("plot() expects an array of numbers (one per candle).");let t=new Array(i.length);for(let e=0;e<i.length;e++){let n=i[e];t[e]=typeof n=="number"&&Number.isFinite(n)?n:null}return t}function re(i,t,e={},n={}){let o=[],a=[],r=[],l=[],c=[],u=[],d=[],h=i.pane==="separate"?"separate":"overlay",m=null,f=0,v=t.close.length,g=(L={})=>{L.pane&&(h=L.pane==="separate"?"separate":"overlay"),Number.isFinite(L.precision)&&(m=L.precision)},y=(L,A,D={})=>{f+=1,o.push({type:L,values:eo(A),title:D.title||L,color:D.color||Wn[o.length%Wn.length],colorUp:D.colorUp||"#26a69a",colorDown:D.colorDown||"#ef5350",width:Number.isFinite(D.width)?D.width:1.5,dash:Array.isArray(D.dash)?D.dash:null})},b=(L,A)=>y("line",L,A),w=(L,A)=>y("area",L,A),x=(L,A)=>y("histogram",L,A),C=(L,A={})=>{typeof L=="number"&&Number.isFinite(L)&&a.push({value:L,color:A.color||"#5c6270",dash:[4,4]})},M=L=>{for(let A of L||[])A&&typeof A=="object"?C(A.value,A):C(A)},k=(L,A,D,$,O={})=>{f+=1,[L,A,D,$].every(U=>Number.isFinite(Number(U)))&&c.push({x1:Number(L),x2:Number(A),top:Number(D),bottom:Number($),color:O.color||"#2962ff",opacity:Number.isFinite(O.opacity)?O.opacity:.15,border:O.border||null,borderOpacity:Number.isFinite(O.borderOpacity)?O.borderOpacity:.8,borderWidth:Number.isFinite(O.borderWidth)?O.borderWidth:1})},S=(L,A,D,$,O={})=>{f+=1,[L,A,D,$].every(U=>Number.isFinite(Number(U)))&&u.push({x1:Number(L),y1:Number(A),x2:Number(D),y2:Number($),color:O.color||"#787b86",width:Number.isFinite(O.width)?O.width:1,dash:Array.isArray(O.dash)?O.dash:null})},N=(L,A,D={})=>{f+=1,!(!Number.isFinite(Number(L))||!Number.isFinite(Number(A)))&&d.push({x:Number(L),y:Number(A),text:D.text==null?"":String(D.text),color:D.color||"#dfe4ee",align:D.align==="left"?"left":D.align==="center"?"center":"right",size:Number.isFinite(D.size)?D.size:10,background:D.background||null})},R=(L,A={})=>{f+=1;let D=Number(L);!Number.isInteger(D)||D<0||D>=v||r.push({index:D,price:Number.isFinite(A.price)?A.price:null,text:A.text==null?"":String(A.text),color:A.color||"#f2c14e",position:A.position==="below"?"below":"above"})},I={number(L,A){l.some($=>$.label===L)||l.push({label:L,type:"number",default:A});let D=e[L];return D!=null&&D!==""&&Number.isFinite(Number(D))?Number(D):A},bool(L,A){l.some($=>$.label===L)||l.push({label:L,type:"bool",default:!!A});let D=e[L];return D==null||D===""?!!A:D===!0||D==="true"||D===1},string(L,A){l.some($=>$.label===L)||l.push({label:L,type:"string",default:String(A??"")});let D=e[L];return D==null?A:String(D)}};try{new Function("candles","ta","input","plot","area","histogram","levels","hline","indicator","marker","box","seg","label","ctx",i.code)(t,Le,I,b,w,x,M,C,g,R,k,S,N,n||{})}catch(L){return{ok:!1,error:L&&L.message?L.message:String(L)}}if(!f&&!i.allowEmpty)return{ok:!1,error:"The script produced no output. Call plot(), area(), histogram(), marker() or box()."};for(let L of o)L.values=L.values.slice(0,v);return{ok:!0,pane:h,plots:o,levels:a,markers:r,boxes:c,lines:u,labels:d,precision:m,inputs:l,name:i.name}}var ln=`// Scripting API ------------------------------------------------------------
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
`,Pt=`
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
`,Rt=[{id:"builtin:volume",name:"Volume",short:"VOL",pane:"separate",code:`indicator({ pane: 'separate', precision: 0 })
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
${Pt}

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
${Pt}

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
${Pt}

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
${Pt}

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
${Pt}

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
${Pt}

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
${Pt}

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
${Pt}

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
`}];var no=[["XAUUSD","Gold / U.S. Dollar","FX","Commodity"],["EURUSD","Euro / U.S. Dollar","FX","Currency"],["GBPUSD","British Pound / U.S. Dollar","FX","Currency"],["USDJPY","U.S. Dollar / Japanese Yen","FX","Currency"],["AUDUSD","Australian Dollar / U.S. Dollar","FX","Currency"],["USDCAD","U.S. Dollar / Canadian Dollar","FX","Currency"],["USDCHF","U.S. Dollar / Swiss Franc","FX","Currency"],["NZDUSD","New Zealand Dollar / U.S. Dollar","FX","Currency"],["AUDCAD","Australian Dollar / Canadian Dollar","FX","Currency"],["AUDCHF","Australian Dollar / Swiss Franc","FX","Currency"],["AUDJPY","Australian Dollar / Japanese Yen","FX","Currency"],["AUDNZD","Australian Dollar / New Zealand Dollar","FX","Currency"],["CADCHF","Canadian Dollar / Swiss Franc","FX","Currency"],["CADJPY","Canadian Dollar / Japanese Yen","FX","Currency"],["CHFJPY","Swiss Franc / Japanese Yen","FX","Currency"],["EURAUD","Euro / Australian Dollar","FX","Currency"],["EURCAD","Euro / Canadian Dollar","FX","Currency"],["EURCHF","Euro / Swiss Franc","FX","Currency"],["EURGBP","Euro / British Pound","FX","Currency"],["EURNZD","Euro / New Zealand Dollar","FX","Currency"],["GBPAUD","British Pound / Australian Dollar","FX","Currency"],["GBPCAD","British Pound / Canadian Dollar","FX","Currency"],["GBPCHF","British Pound / Swiss Franc","FX","Currency"],["GBPNZD","British Pound / New Zealand Dollar","FX","Currency"],["NZDCAD","New Zealand Dollar / Canadian Dollar","FX","Currency"],["NZDCHF","New Zealand Dollar / Swiss Franc","FX","Currency"],["NZDJPY","New Zealand Dollar / Japanese Yen","FX","Currency"],["USDSGD","U.S. Dollar / Singapore Dollar","FX","Currency"],["USDZAR","U.S. Dollar / South African Rand","FX","Currency"],["USDMXN","U.S. Dollar / Mexican Peso","FX","Currency"],["XAGUSD","Silver / U.S. Dollar","FX","Commodity"],["WTI","WTI Crude Oil","NYM","Commodity"],["UKOIL","Brent Crude Oil","ICE","Commodity"],["NGAS","Natural Gas","NYM","Commodity"],["COPPER","Copper","COMEX","Commodity"],["XAUUSD247","Gold 24/7","OTC","Commodity"],["BTC-USD","Bitcoin USD","CCC","Cryptocurrency"],["ETH-USD","Ethereum USD","CCC","Cryptocurrency"],["SPX","S&P 500","SNP","Index"],["NAS100","Nasdaq 100","NASDAQ","Index"],["US30","Dow Jones 30","DJI","Index"],["GER40","DAX 40","XETRA","Index"],["UK100","FTSE 100","LSE","Index"],["JP225","Nikkei 225","TSE","Index"],["AUS200","Australia 200","ASX","Index"],["HK50","Hong Kong 50","HKEX","Index"],["FRA40","France 40","EURONEXT","Index"],["ESTX50","Euro Stoxx 50","EUREX","Index"],["US2000","Russell 2000","NYSE","Index"],["VIX","CBOE Volatility Index","CBOE","Index"],["SOL-USD","Solana USD","CCC","Cryptocurrency"],["XRP-USD","XRP USD","CCC","Cryptocurrency"],["ADA-USD","Cardano USD","CCC","Cryptocurrency"],["DOGE-USD","Dogecoin USD","CCC","Cryptocurrency"],["LTC-USD","Litecoin USD","CCC","Cryptocurrency"],["BCH-USD","Bitcoin Cash USD","CCC","Cryptocurrency"],["LINK-USD","Chainlink USD","CCC","Cryptocurrency"],["DOT-USD","Polkadot USD","CCC","Cryptocurrency"],["AVAX-USD","Avalanche USD","CCC","Cryptocurrency"],["XLM-USD","Stellar USD","CCC","Cryptocurrency"],["TRX-USD","TRON USD","CCC","Cryptocurrency"],["SHIB-USD","Shiba Inu USD","CCC","Cryptocurrency"],["ATOM-USD","Cosmos USD","CCC","Cryptocurrency"],["AAPL","Apple Inc.","NASDAQ","Equity"],["NVDA","NVIDIA Corporation","NASDAQ","Equity"],["TSLA","Tesla, Inc.","NASDAQ","Equity"]],Ee=no.map(([i,t,e,n])=>({symbol:i,name:t,exchange:e,type:n})),cn=new Map(Ee.map(i=>[i.symbol,i])),io=["XAUUSD","XAUUSD247","EURUSD","GBPUSD","USDJPY","BTC-USD","ETH-USD","SOL-USD","XRP-USD","SPX","AAPL","NVDA"],Ae=io.map(i=>cn.get(i)).filter(Boolean),oo={btcusd:"BTC-USD",btc:"BTC-USD",ethusd:"ETH-USD",eth:"ETH-USD",gold247:"XAUUSD247",gold:"XAUUSD",silver:"XAGUSD",nasdaq:"NAS100",dax:"GER40",dow:"US30",sp500:"SPX",sandp:"SPX"};function Hn(i){return i&&cn.get(String(i).toUpperCase())||null}function Vn(i){let t=String(i||"").trim().toLowerCase();if(!t)return Ae.map(o=>({...o}));let e=[];Ee.forEach((o,a)=>{let r=o.symbol.toLowerCase(),l=o.name.toLowerCase(),c=0;if(r===t)c=0;else if(r.startsWith(t))c=1;else if(l.startsWith(t))c=2;else if(r.includes(t))c=3;else if(l.includes(t))c=4;else return;e.push({item:o,score:c,order:a})});let n=oo[t];if(n&&!e.some(o=>o.item.symbol===n)){let o=cn.get(n);o&&e.push({item:o,score:0,order:-1})}return e.sort((o,a)=>o.score-a.score||o.order-a.order),e.slice(0,12).map(o=>({...o.item}))}var so=["USD","CAD","EUR","GBP","CHF","JPY","CNY","AUD","NZD"],ao={USD:"#ff5c5c",CAD:"#ff8a65",EUR:"#5b8dff",GBP:"#ffb74d",CHF:"#ff6b9d",JPY:"#b388ff",CNY:"#ff5252",AUD:"#4dd0e1",NZD:"#64b5f6"},De=Math.PI/180;function Te(i){let t=String(i||"").toLowerCase();return t==="high"?3:t==="medium"?2:t==="low"?1:0}function ro(i){return String(i).padStart(2,"0")}function lt(i){return String(i??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function un(i){return new Date(i).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}function dn(i){let t=Math.round((i-Date.now())/6e4);if(t<=0)return"released";if(t<60)return`in ${t}m`;let e=Math.floor(t/60);return e<24?`in ${e}h ${ro(t%60)}m`:`in ${Math.floor(e/24)}d ${e%24}h`}function Yn(){let i=document.getElementById("factory-modal");if(!i)return;let t=document.getElementById("open-factory"),e=document.getElementById("close-factory"),n=document.getElementById("factory-globe"),o=document.getElementById("factory-news"),a=document.getElementById("factory-count"),r=document.getElementById("factory-source"),l=document.getElementById("factory-clock"),c=document.getElementById("factory-ticker-track"),u=document.getElementById("factory-globe-tip");if(!n||!o||!c)return;let d=n.getContext("2d");if(!d)return;let h=[],m=null,f=!1,v=0,g=0,y=null,b=1,w=1,x=1,C=[],M=0,k=new Int8Array(0),S={yaw:-.72,pitch:.3,zoom:1,vx:0,vy:0,dragging:!1,lastX:0,lastY:0},N=new Map,R=[[],[],[],[],[]],I=["rgba(68, 118, 172, 0.52)","#93a2b8","#ffb74d","#ff5c5c","#ff2e2e"],L=[1.15,1.3,1.8,2.2,2.5];function A(){let F=n.getBoundingClientRect();b=Math.max(200,Math.floor(F.width)),w=Math.max(200,Math.floor(F.height)),x=Math.min(2,window.devicePixelRatio||1),n.width=Math.floor(b*x),n.height=Math.floor(w*x),d.setTransform(x,0,0,x,0,0)}async function D(){return m||y||(y=(async()=>{try{let F=await fetch("/static/data/globe.json",{cache:"force-cache"}).then(Y=>Y.json()),P=await fetch("/static/data/globe.bin",{cache:"force-cache"}).then(Y=>Y.arrayBuffer()),z=Number(F.count)||0,B=new Float32Array(z),W=new Float32Array(z),X=new Int8Array(z),H=new Float32Array(z),J=new Float32Array(z),ot=new Float32Array(z),nt=new DataView(P);for(let Y=0;Y<z;Y++){let rt=Y*9,yt=nt.getFloat32(rt,!0),kt=nt.getFloat32(rt+4,!0);B[Y]=yt,W[Y]=kt,X[Y]=nt.getInt8(rt+8);let q=yt*De,G=kt*De,K=Math.cos(q);H[Y]=K*Math.sin(G),J[Y]=Math.sin(q),ot[Y]=K*Math.cos(G)}m={lat:B,lon:W,ccy:X,count:z,ux:H,uy:J,uz:ot},$()}catch{m=null}})()),y}function $(){N.clear();for(let z of h){if(z.lat==null||z.lon==null)continue;let B=N.get(z.currency);(!B||Te(z.impact)>Te(B.impact))&&N.set(z.currency,z)}let F=m?.count||0;if(k.length!==F?k=new Int8Array(F):k.fill(0),!m)return;let{ccy:P}=m;for(let z=0;z<F;z++){let B=P[z];if(B<0)continue;let W=N.get(so[B]);W&&(k[z]=Math.max(1,Te(W.impact)))}}function O(F){let P=String(F||"").toLowerCase();return P==="high"?"high":P==="medium"?"medium":"low"}function U(){if($(),a&&(a.textContent=`${h.length} events`),o.innerHTML="",!h.length){let P=document.createElement("div");P.className="factory-empty",P.textContent="No upcoming events in the feed right now. The globe still shows live country data.",o.appendChild(P);return}let F="";for(let P of h.slice(0,60)){let B=new Date(P.timestamp).toLocaleDateString([],{weekday:"short",month:"short",day:"numeric"});if(B!==F){F=B;let rt=document.createElement("div");rt.className="factory-day",rt.textContent=B,o.appendChild(rt)}let W=document.createElement("div");W.className=`factory-event ${O(P.impact)}`;let X=document.createElement("div");X.className="factory-event-time",X.textContent=un(P.timestamp);let H=document.createElement("div");H.className="factory-event-ccy",H.textContent=P.currency||"\u2014";let J=document.createElement("div");J.className="factory-event-body";let ot=document.createElement("div");ot.className="factory-event-title",ot.textContent=P.title;let nt=document.createElement("div");nt.className="factory-event-meta",nt.textContent=`${P.impact||"Event"} \xB7 F ${P.forecast||"\u2014"} \xB7 P ${P.previous||"\u2014"}`;let Y=document.createElement("div");Y.className="factory-event-countdown",Y.dataset.ts=String(P.timestamp),Y.textContent=dn(P.timestamp),J.append(ot,nt,Y),W.append(X,H,J),o.appendChild(W)}}function it(){if(c.innerHTML="",!h.length)return;let F=h.slice(0,18),P=document.createDocumentFragment();for(let z=0;z<2;z++)for(let B of F){let W=document.createElement("span");W.className="factory-ticker-item";let X=String(B.impact||"").toLowerCase(),H=X==="high"?"hi":X==="medium"?"md":"";W.innerHTML=`<b>${lt(B.currency||"\u2014")}</b><span>${lt(un(B.timestamp))}</span><span class="${H}">${lt(B.impact||"")}</span><span>${lt(B.title)}</span><span>F ${lt(B.forecast||"\u2014")} \xB7 P ${lt(B.previous||"\u2014")}</span>`,P.appendChild(W)}c.appendChild(P)}function Mt(){for(let F of o.querySelectorAll("[data-ts]")){let P=Number(F.dataset.ts);P&&(F.textContent=dn(P))}}async function V(){try{let F=await fetch("/api/factory",{cache:"no-store"});if(!F.ok)throw new Error("feed");let P=await F.json();h=(P.events||[]).filter(z=>Number.isFinite(Number(z.timestamp))),g=Date.now(),r&&(r.textContent=`${P.source||"ForexFactory"} \xB7 ${h.length}`),U(),it()}catch{!h.length&&r&&(r.textContent="Feed unavailable \xB7 retrying")}}function Z(F,P,z,B,W){let X=F*De,H=P*De+S.yaw,J=Math.cos(X),ot=J*Math.sin(H),nt=Math.sin(X),Y=J*Math.cos(H),rt=nt*z-Y*B,yt=nt*B+Y*z;return{x:b/2+ot*W,y:w*.5-rt*W,z:yt}}function gt(F){if(v=0,!f)return;if(F-M<24){v=requestAnimationFrame(gt);return}M=F,S.dragging||(S.yaw+=.00115+S.vx,S.pitch+=S.vy,S.vx*=.94,S.vy*=.94,S.pitch=Math.max(-1.15,Math.min(1.15,S.pitch))),d.clearRect(0,0,b,w);let P=Math.min(b,w)*.37*S.zoom,z=b/2,B=w*.5,W=d.createRadialGradient(z,B,P*.1,z,B,P*1.35);W.addColorStop(0,"rgba(24, 58, 96, 0.42)"),W.addColorStop(.65,"rgba(15, 31, 52, 0.25)"),W.addColorStop(1,"rgba(6, 10, 16, 0)"),d.fillStyle=W,d.beginPath(),d.arc(z,B,P*1.35,0,Math.PI*2),d.fill(),d.strokeStyle="rgba(66, 126, 180, 0.22)",d.lineWidth=1,d.beginPath(),d.arc(z,B,P,0,Math.PI*2),d.stroke();let X=Math.cos(S.pitch),H=Math.sin(S.pitch);for(let J of R)J.length=0;if(C=[],m){let{ux:J,uy:ot,uz:nt,count:Y}=m,rt=Math.cos(S.yaw),yt=Math.sin(S.yaw);for(let q=0;q<Y;q++){let G=J[q],K=ot[q],ut=nt[q],se=G*rt+ut*yt,ae=ut*rt-G*yt,Tn=K*X-ae*H;if(K*H+ae*X<=.015)continue;let jt=k[q]||0;R[jt].push(z+se*P,B-Tn*P)}for(let q=0;q<R.length;q++){let G=R[q];if(!G.length)continue;d.fillStyle=I[q];let K=L[q];d.beginPath();for(let ut=0;ut<G.length;ut+=2)d.rect(G[ut],G[ut+1],K,K);d.fill()}let kt=1+Math.sin(F/260)*.7;for(let[q,G]of N){if(G.lat==null||G.lon==null)continue;let K=Z(G.lat,G.lon,X,H,P);if(K.z<=0)continue;let ut=ao[q]||"#ff5c5c",se=Te(G.impact);C.push({x:K.x,y:K.y,event:G}),d.strokeStyle=ut,d.globalAlpha=.8,d.lineWidth=1.2,d.beginPath(),d.arc(K.x,K.y,(se>=3?7:5)*kt,0,Math.PI*2),d.stroke(),d.globalAlpha=1,d.fillStyle=ut,d.beginPath(),d.arc(K.x,K.y,se>=3?2.6:2,0,Math.PI*2),d.fill(),d.font="9px ui-sans-serif, system-ui, sans-serif",d.textAlign="left",d.textBaseline="middle",d.fillStyle="rgba(210, 220, 238, 0.8)",d.fillText(q,K.x+8,K.y)}}v=requestAnimationFrame(gt)}function Vt(){A(),m||D(),v||(v=requestAnimationFrame(gt))}function Dt(){v&&cancelAnimationFrame(v),v=0}function Yt(F){if(!u)return;let P=n.getBoundingClientRect(),z=F.clientX-P.left,B=F.clientY-P.top,W=null,X=16;for(let J of C){let ot=Math.hypot(J.x-z,J.y-B);ot<X&&(X=ot,W=J)}if(!W||S.dragging){u.hidden=!0;return}let H=W.event;u.innerHTML=`<strong>${lt(H.currency)}</strong> \xB7 ${lt(H.impact)}<br>${lt(H.title)}<br>${lt(un(H.timestamp))} \xB7 ${lt(dn(H.timestamp))} \xB7 F ${lt(H.forecast||"\u2014")} / P ${lt(H.previous||"\u2014")}`,u.style.left=`${Math.min(z+16,b-270)}px`,u.style.top=`${Math.min(B+14,w-90)}px`,u.hidden=!1}n.addEventListener("pointerdown",F=>{S.dragging=!0,S.lastX=F.clientX,S.lastY=F.clientY,S.vx=0,S.vy=0,n.setPointerCapture?.(F.pointerId)}),n.addEventListener("pointermove",F=>{if(S.dragging){let P=F.clientX-S.lastX,z=F.clientY-S.lastY;S.lastX=F.clientX,S.lastY=F.clientY,S.yaw+=P*.005,S.pitch=Math.max(-1.15,Math.min(1.15,S.pitch+z*.004)),S.vx=P*35e-5,S.vy=z*15e-5,u&&(u.hidden=!0)}else Yt(F)});let bt=()=>{S.dragging=!1,S.vx=Math.max(-.01,Math.min(.01,S.vx))};n.addEventListener("pointerup",bt),n.addEventListener("pointerleave",()=>{bt(),u&&(u.hidden=!0)}),n.addEventListener("wheel",F=>{F.preventDefault(),S.zoom=Math.max(.65,Math.min(2.6,S.zoom*Math.exp(-F.deltaY*.0012)))},{passive:!1});function Ct(){f=!0,i.hidden=!1,document.body.classList.add("factory-open"),Vt(),V(),D(),A(),l&&(l.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`)}function oe(){f=!1,i.hidden=!0,document.body.classList.remove("factory-open"),Dt(),u&&(u.hidden=!0)}t?.addEventListener("click",Ct),e?.addEventListener("click",oe),i.addEventListener("mousedown",F=>{F.target===i&&oe()}),window.addEventListener("keydown",F=>{F.key==="Escape"&&f&&oe()}),new ResizeObserver(()=>{f&&(A(),m&&(v||(v=requestAnimationFrame(gt))))}).observe(n),setInterval(()=>{f&&(l&&(l.textContent=`${new Date().toLocaleTimeString("en-GB",{timeZone:"UTC",hour12:!1})} UTC`),Mt(),Date.now()-g>6e4&&V())},1e3),window.addEventListener("resize",()=>{f&&A()})}var p=i=>document.getElementById(i),oi="pyview.snapshot.v1",si="pyview_settings",lo=180,co=3800,uo=new Set(["candles","hollow","bars","line","area","heikin"]),ho=new Set(["summary","indicators","objects","watchlist","alerts","settings"]),ze="XAUUSD",jn="Gold / U.S. Dollar",po={candles:"Candles",hollow:"Hollow candles",bars:"OHLC bars",line:"Line",area:"Area",heikin:"Heikin Ashi"},fo=40,mo=3e5,go=400,bo=120,yo=new Set(["trendline","hline","rect","fib","measure","longpos","shortpos","frvp"]),vo=new Set(["longpos","shortpos"]),wo=/^[A-Za-z0-9.^=\-]{1,24}\|[A-Za-z0-9*]{1,6}$/,xo=["6mo","1mo","3mo","1y","5d","1d","2y","5y","ytd","max"],Co={"1d":"1D","5d":"5D","1mo":"1M","3mo":"3M","6mo":"6M",ytd:"YTD","1y":"1Y","2y":"2Y","5y":"5Y",max:"All"},So=[{id:"1m",label:"1m",ranges:["1d","5d"]},{id:"5m",label:"5m",ranges:["1d","5d","1mo","3mo"]},{id:"15m",label:"15m",ranges:["1d","5d","1mo","3mo"]},{id:"30m",label:"30m",ranges:["1d","5d","1mo","3mo"]},{id:"1h",label:"1h",ranges:["1d","5d","1mo","3mo"]},{id:"1d",label:"1D",ranges:["1d","5d","1mo","3mo","6mo","ytd","1y","2y","5y","max"]},{id:"1wk",label:"1W",ranges:["3mo","6mo","ytd","1y","2y","5y","max"]},{id:"1mo",label:"1M",ranges:["1y","2y","5y","max"]}],ai="Data service unreachable \u2014 the built-in symbol list still works.";function Mo(){return{defaultSymbol:ze,defaultInterval:"1d",defaultRange:"6mo",intervals:So.map(i=>({id:i.id,label:i.label,ranges:i.ranges.map(t=>({id:t,label:Co[t]||t}))})),popular:Ae}}var Gt=/^[A-Za-z0-9.^=\-]{1,24}$/,Sn=new Set(["15s","30s","1m","3m","5m","15m","30m","45m","1h","2h","4h","6h"]),Xe=new Set(["15s","30s"]),ri=["1m","5m","15m","1h","4h","1d"],ko=150,Lo=["XAUUSD","EURUSD","GBPUSD","USDJPY","BTC-USD"],Ot="builtin:volume",Re={chartType:"candles",logScale:!1,showGrid:!0,background:"#131722",gridColor:"#1e2430",upColor:"#089981",downColor:"#f23645",upBorderColor:"#089981",downBorderColor:"#f23645",upWickColor:"#089981",downWickColor:"#f23645",borderVisible:!0,wickVisible:!0,lineColor:"#2962ff",live:!0,liveOff:!1,timezone:"",chartShift:10,panelWidth:360,favouriteIntervals:[...ri]},Xn=260,Eo=720,li=i=>{let t=Math.max(Xn,(typeof window>"u"?1280:window.innerWidth)-420),e=Math.min(Eo,t);return Math.min(Math.max(Math.round(Number(i)||360),Xn),e)},Mn=i=>Math.min(Math.max(Math.round(Number(i)||0),0),60),E=new Me(p("chart"),p("chart-overlay")),s={meta:null,symbol:ze,name:jn,interval:"1d",range:"6mo",candles:[],dataMeta:null,active:[],customs:[],results:[],errors:new Map,expanded:new Set,tab:"watchlist",instrument:{symbol:ze,name:jn,exchange:"FX",type:"Commodity"},settings:{...Re},watchlist:[...Lo],quotes:new Map,drawings:{},views:{},viewRestoredKey:null,alerts:[],overview:null,lastSummary:null,undoStack:[],redoStack:[],applyingHistory:!1,replay:null,token:0,liveTimer:null,liveInFlight:!1,livePrice:null,livePrevClose:null,liveBarTime:null,spot:null,spotStream:null,lastRefreshAt:0,quoteTimer:null,clockTimer:null,serverSaveTimer:null,statusText:"Connecting\u2026",renderStats:null,searchResults:[],searchIndex:-1,searchTimer:null,searchToken:0,metaOffline:!1,metaRetry:null,chartDrawingKey:null,editingId:null,legacyShowVolume:!1},le=new Map,_n=new Map,_e=()=>typeof crypto<"u"&&crypto.randomUUID?crypto.randomUUID():`id-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;function ft(i){return String(i).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function _(i,t=E.precision){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:t,maximumFractionDigits:t}):"\u2014"}function $e(i){if(!Number.isFinite(i))return"\u2014";let t=Math.abs(i);return t>=1e9?`${(i/1e9).toFixed(2)}B`:t>=1e6?`${(i/1e6).toFixed(2)}M`:t>=1e3?`${(i/1e3).toFixed(1)}K`:String(Math.round(i))}function Ao(i){return Number.isFinite(i)?i.toLocaleString("en-US",{minimumFractionDigits:5,maximumFractionDigits:5}):"\u2014"}function ge(i){let t={time:[],open:[],high:[],low:[],close:[],volume:[]};for(let[e,n,o,a,r,l]of i)t.time.push(e),t.open.push(n),t.high.push(o),t.low.push(a),t.close.push(r),t.volume.push(l);return t}function ct(i){for(let t=i.length-1;t>=0;t--)if(i[t]!=null)return i[t];return null}function st(){return s.meta?.intervals.find(i=>i.id===s.interval)?.label||s.interval}function be(){return s.meta?.intervals.find(i=>i.id===s.interval)?.ranges.find(i=>i.id===s.range)?.label||s.range}var de=i=>!!i&&vo.has(i.type);function Jt(){return`${s.symbol}|${s.interval}`}function kn(){return`${s.symbol}|*`}function fn(i){let t=s.drawings[i];return Array.isArray(t)?t:[]}function qe(){let i=[],t=new Set;for(let[e,n]of Object.entries(s.drawings)){if(!Array.isArray(n)||e.split("|")[0]!==s.symbol)continue;let o=e===Jt();for(let a of n){if(!a||t.has(a.id))continue;let r=de(a);!r&&!o||r&&!o&&!Number.isFinite(a.p1?.time)||(t.add(a.id),i.push(a))}}return i}function ci(){E.setDrawings(qe())}function Do(){let i=kn(),t=fn(i).slice(),e=new Set(t.map(o=>o.id)),n=!1;for(let o of Object.keys(s.drawings)){if(o===i||o.split("|")[0]!==s.symbol)continue;let a=Array.isArray(s.drawings[o])?s.drawings[o]:[],r=a.filter(de).filter(c=>Number.isFinite(c.p1?.time));if(!r.length)continue;for(let c of r)e.has(c.id)||(e.add(c.id),t.push(c));let l=a.filter(c=>!r.includes(c));l.length?s.drawings[o]=l:delete s.drawings[o],n=!0}n&&(s.drawings[i]=t,ci(),Ln())}var qn=0;function ui(i=!1){let t=performance.now();if(!i&&t-qn<200)return;qn=t;let e=s.renderStats?` \xB7 draw ${s.renderStats.ms.toFixed(1)} ms`:"";p("status").textContent=`${s.statusText}${e}`}function mt(i){s.statusText=i,ui(!0)}function At(i,t=!1){let e=p("chart-message");e.hidden=!1,e.textContent=i,e.classList.toggle("error",!!t)}function Qt(){let i=p("chart-message");i.hidden=!0,i.textContent="",i.classList.remove("error")}function hn(i){i?At("Loading chart\u2026"):p("chart-message").textContent==="Loading chart\u2026"&&Qt()}async function zt(i,{timeout:t=2e4}={}){let e=typeof AbortController=="function"?new AbortController:null,n=e?setTimeout(()=>e.abort(),t):null;try{let o=await fetch(i,e?{signal:e.signal}:void 0),a=null;try{a=await o.json()}catch{a=null}if(!o.ok)throw new Error(a?.error||`Request failed (${o.status})`);return a}catch(o){throw o&&o.name==="AbortError"?new Error("Request timed out"):o}finally{n&&clearTimeout(n)}}function To(i,t,e){let n=new Blob([i],{type:e}),o=URL.createObjectURL(n),a=document.createElement("a");a.href=o,a.download=t,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(o),1e3)}function No(i){try{let t=localStorage.getItem(i);return t?JSON.parse(t):null}catch{return null}}var $t=i=>typeof i=="string"&&/^#[0-9a-f]{6}$/i.test(i);function Io(){let i=No(oi);return i&&typeof i=="object"?i:null}var Bt=i=>{let t=Number(i);return Number.isFinite(t)?t:null};function Zn(i){if(!i||typeof i!="object")return null;let t=Bt(i.index),e=Bt(i.price);if(t===null||e===null||Math.abs(t)>1e6||Math.abs(e)>1e12)return null;let n=Bt(i.time),o={index:t,price:e};return n!==null&&Math.abs(n)<1e15&&(o.time=n),o}function Po(i){if(!i||typeof i!="object"||!yo.has(i.type))return null;let t=Zn(i.p1);if(!t)return null;let e=i.p2?Zn(i.p2):null,o={id:typeof i.id=="string"&&i.id.length<=80?i.id:`drawing-${_e()}`,type:i.type,p1:t};if(e&&(o.p2=e),i.levels&&typeof i.levels=="object"){let a=Bt(i.levels.entry),r=Bt(i.levels.stop),l=Bt(i.levels.target);a!==null&&r!==null&&l!==null&&(o.levels={entry:a,stop:r,target:l})}if(i.settings&&typeof i.settings=="object"){let a={};for(let r of["accountSize","riskPercent","lotSize","leverage","qtyPrecision","rows","valueArea"]){let l=Bt(i.settings[r]);l!==null&&(a[r]=l)}typeof i.settings.showLevels=="boolean"&&(a.showLevels=i.settings.showLevels),Object.keys(a).length&&(o.settings=a)}return o}function Ro(i){let t={};if(!i||typeof i!="object"||Array.isArray(i))return t;let e=0;for(let[n,o]of Object.entries(i)){if(!wo.test(n)||!Array.isArray(o))continue;if(e+=1,e>bo)break;let a=[],r=new Set;for(let l of o){if(a.length>=go)break;let c=Po(l);!c||r.has(c.id)||(r.add(c.id),a.push(c))}a.length&&(t[n]=a)}return t}function Gn(i){if(!i||typeof i!="object")return!1;if(typeof i.symbol=="string"&&Gt.test(i.symbol)&&(s.symbol=i.symbol.toUpperCase()),typeof i.name=="string"&&i.name&&(s.name=i.name),i.instrument&&typeof i.instrument=="object"&&(s.instrument={symbol:s.symbol,name:i.instrument.name||s.name,exchange:i.instrument.exchange||"",type:i.instrument.type||""}),s.meta?.intervals.some(e=>e.id===i.interval)&&(s.interval=i.interval),s.meta?.intervals.find(e=>e.id===s.interval)?.ranges.some(e=>e.id===i.range)&&(s.range=i.range),i.settings&&typeof i.settings=="object"){s.settings={...Re,...i.settings},uo.has(s.settings.chartType)||(s.settings.chartType="candles");for(let a of["background","gridColor","upColor","downColor","upBorderColor","downBorderColor","upWickColor","downWickColor","lineColor"])$t(s.settings[a])||(s.settings[a]=Re[a]);let e=i.settings;Object.prototype.hasOwnProperty.call(e,"upBorderColor")||(s.settings.upBorderColor=s.settings.upColor),Object.prototype.hasOwnProperty.call(e,"downBorderColor")||(s.settings.downBorderColor=s.settings.downColor),Object.prototype.hasOwnProperty.call(e,"upWickColor")||(s.settings.upWickColor=s.settings.upBorderColor),Object.prototype.hasOwnProperty.call(e,"downWickColor")||(s.settings.downWickColor=s.settings.downBorderColor);let n=s.settings.downColor.replace("#","");((.2126*parseInt(n.slice(0,2),16)+.7152*parseInt(n.slice(2,4),16)+.0722*parseInt(n.slice(4,6),16))/255<.12||s.settings.downColor===s.settings.upColor)&&(s.settings.downColor=Re.downColor);for(let a of["logScale","showGrid","live","borderVisible","wickVisible","liveOff"])s.settings[a]=!!s.settings[a];if(s.settings.liveOff!==!0&&(s.settings.live=!0),s.settings.timezone=typeof i.settings.timezone=="string"?i.settings.timezone:"",s.settings.chartShift=Mn(s.settings.chartShift),s.settings.panelWidth=li(i.settings.panelWidth),Array.isArray(i.settings.favouriteIntervals)){let a=(s.meta?.intervals||[]).map(l=>l.id),r=i.settings.favouriteIntervals.filter(l=>typeof l=="string").map(l=>a.includes(l)?l:a.find(c=>c.toLowerCase()===l.toLowerCase())).filter(l=>!!l);s.settings.favouriteIntervals=[...new Set(r)].slice(0,12),s.settings.favouriteIntervals.length||(s.settings.favouriteIntervals=[...ri])}Object.prototype.hasOwnProperty.call(i.settings,"showVolume")&&(s.legacyShowVolume=!!i.settings.showVolume,delete s.settings.showVolume)}Array.isArray(i.active)&&(s.active=i.active.filter(e=>e&&e.id&&typeof e.code=="string"&&(e.pane==="overlay"||e.pane==="separate")).map(e=>({...e,hidden:!!e.hidden,inputs:e.inputs&&typeof e.inputs=="object"?e.inputs:{},styles:e.styles&&typeof e.styles=="object"?e.styles:{}})));for(let e of s.active){let n=Rt.find(o=>o.id===(e.sourceId||e.id));n&&(e.id=n.id,e.sourceId=n.id,e.name=n.name,e.pane=n.pane,e.code=n.code,e.allowEmpty=n.allowEmpty)}if(s.legacyShowVolume&&!s.active.some(e=>e.id===Ot)&&s.active.unshift(ts()),s.legacyShowVolume=!1,ho.has(i.tab)&&(s.tab=i.tab),Array.isArray(i.watchlist)&&(s.watchlist=i.watchlist.filter(e=>typeof e=="string"&&Gt.test(e)).slice(0,15)),Array.isArray(i.alerts)&&(s.alerts=i.alerts.filter(e=>e&&Gt.test(String(e.symbol||""))).map(e=>({id:e.id||_e(),symbol:String(e.symbol).toUpperCase(),price:Number(e.price)||0,direction:e.direction==="below"?"below":"above",triggered:!!e.triggered,createdAt:Number(e.createdAt)||Date.now()})).slice(0,30)),Array.isArray(i.customs)&&(s.customs=i.customs.filter(e=>e&&e.id&&typeof e.code=="string")),i.drawings&&typeof i.drawings=="object"&&!Array.isArray(i.drawings)&&(s.drawings=Ro(i.drawings)),i.views&&typeof i.views=="object"&&!Array.isArray(i.views)){s.views={};for(let[e,n]of Object.entries(i.views)){if(!n||typeof n!="object")continue;let o=Number(n.offset),a=Number(n.count);if(!Number.isFinite(o)||!Number.isFinite(a)||a<1)continue;let r=n.manualScale;s.views[e]={offset:o,count:a,manualScale:r&&Number.isFinite(Number(r.min))&&Number.isFinite(Number(r.max))?{min:Number(r.min),max:Number(r.max)}:null}}}return!0}function Fo(){return{savedAt:Date.now(),symbol:s.symbol,name:s.name,instrument:s.instrument,interval:s.interval,range:s.range,settings:s.settings,active:s.active,tab:s.tab,watchlist:s.watchlist,alerts:s.alerts,customs:s.customs,drawings:s.drawings,views:s.views}}function zo(){let i={savedAt:Date.now(),symbol:s.symbol,name:s.name,instrument:s.instrument,interval:s.interval,range:s.range,settings:s.settings,watchlist:s.watchlist,tab:s.tab,active:s.active.map(({code:t,...e})=>e)};return JSON.stringify(i).length>co&&delete i.active,i}function $o(i,t,e){let n=new Date(Date.now()+e*864e5).toUTCString();document.cookie=`${i}=${encodeURIComponent(t)}; path=/; expires=${n}; SameSite=Lax`}function Bo(i){let t=document.cookie.match(new RegExp(`(?:^|; )${i}=([^;]*)`));if(!t)return null;try{return decodeURIComponent(t[1])}catch{return null}}function Oo(){let i=Bo(si);if(!i)return null;try{let t=JSON.parse(i);return t&&typeof t=="object"?t:null}catch{return null}}function St(){let i=Fo();try{localStorage.setItem(oi,JSON.stringify(i))}catch{}try{$o(si,JSON.stringify(zo()),lo)}catch{}clearTimeout(s.serverSaveTimer),s.serverSaveTimer=setTimeout(()=>{let t=JSON.stringify({...i,savedAt:0});if(t===Ne)return;let e=Date.now();e<pn+12e4||(Ne=t,pn=e,fetch("/api/workspace",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)}).then(n=>{n.ok||(Ne="",pn=Date.now()+6*36e5)}).catch(()=>{Ne=""}))},1200)}var Ne="",pn=0,et=St,di=St,Kn=null,mn="",gn=!1;function Uo(){if(gn||!E.count)return;let i=E.getViewState(),t=JSON.stringify(i);t!==mn&&(mn=t,s.views[Jt()]=i,clearTimeout(Kn),Kn=setTimeout(()=>St(),700))}var Ln=St,bn=St;async function Wo(){let i=Io(),t=null;try{t=await zt("/api/workspace")}catch{t=null}let e=t&&Object.keys(t).length&&Number(t.savedAt)||0,n=i&&Number(i.savedAt)||0,o=i&&n>e?i:e?t:i;o&&Gn(o);let a=Oo(),r=a&&Number(a.savedAt)||0;return a&&r>Math.max(e,n)&&Gn(a),o&&o===i&&n>e&&St(),!!(o||a)}function Ho(){return Sn.has(s.interval)?15e3:6e4}function Ze(){p("tv-symbol").textContent=s.symbol,p("tv-symbol-sub").textContent=s.name||s.instrument?.name||""}function Jn(i,{preserveView:t=!1,fromCache:e=!1}={}){s.candles=i.candles,s.dataMeta=i,s.livePrice=null,s.livePrevClose=null,s.spot=null,s.liveBarTime=i.candles.length?i.candles[i.candles.length-1][0]:null;let n=Jt();gn=!0;let o=`${s.symbol}|${s.interval}`;s.chartDrawingKey!==o&&E.setDrawings([]),E.setData(i.candles,{...i,intervalLabel:st(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:t}),s.views[n]&&s.viewRestoredKey!==n&&(E.setViewState(s.views[n]),s.viewRestoredKey=n),gn=!1,mn=JSON.stringify(E.getViewState()),s.chartDrawingKey=o,E.setDrawings(qe()),Do(),at(),Ut(),Wt(),Ft(),xt(),hi();let a=i.cached||e?"cache":`${Math.round(Number(i.fetchMs)||0)} ms`;mt(`${i.candles.length} bars \xB7 ${st()} \xB7 ${be()} \xB7 ${a}`),Vo()}async function Ht({silent:i=!1,preserveView:t=!1,force:e=!1}={}){if(s.replay&&te(!1),Xe.has(s.interval)){s.settings.live||(s.settings.live=!0,we()),s.token+=1,s.candles=[],s.dataMeta={symbol:s.symbol,interval:s.interval,range:s.range,candles:[]},s.liveBarTime=null,E.setData([],{symbol:s.symbol,intervalLabel:st(),name:s.name}),at(),Ut(),Wt(),Ft(),xt(),hn(!1),At(`${st()} bars build from the live tick tape \u2014 keep this tab open.`,!1),mt(`Waiting for ${st()} ticks\u2026`);return}let n=++s.token,o=`${s.symbol}|${s.interval}|${s.range}`,a=le.get(o),r=a&&Date.now()-a.at<Ho();if(!e&&a){if(Qt(),Jn(a.data,{preserveView:t,fromCache:!0}),r)return}else i||hn(!0);Qt();try{let l=new URLSearchParams({symbol:s.symbol,interval:s.interval,range:s.range}),c=await zt(`/api/history?${l}`);if(n!==s.token)return;le.set(o,{data:c,at:Date.now()}),le.size>fo&&le.delete(le.keys().next().value),Jn(c,{preserveView:t||!!a})}catch(l){if(n!==s.token)return;a?mt("Refresh failed \xB7 showing cached chart"):(s.candles=[],s.dataMeta=null,E.setData([],{}),at(),Ut(),Wt(),Ft(),xt(),At(l.message,!0),mt("Unable to load data"))}finally{n===s.token&&hn(!1)}}async function Vo(i=!1){let t=s.symbol,e=_n.get(t);if(!i&&e&&Date.now()-e.at<mo){s.overview=e.data,xt();return}try{let n=await zt(`/api/overview?symbol=${encodeURIComponent(t)}`);if(s.symbol!==t)return;_n.set(t,{data:n,at:Date.now()}),s.overview=n,n.name&&(!s.instrument?.name||s.instrument.name===s.symbol)&&(s.name=n.name),s.instrument&&(s.instrument={symbol:t,name:n.name||s.instrument.name||s.name,exchange:n.exchange||s.instrument.exchange||"",type:n.type||s.instrument.type||""}),Ze(),xt()}catch{}}function Ut(){let i=p("quote-price"),t=p("quote-change"),e=p("quote-name");if(Ze(),!s.candles.length){i.textContent="\u2014",t.textContent="",t.className="quote-change",e.textContent=s.name||s.symbol;return}let n=s.candles[s.candles.length-1],o=s.candles[s.candles.length-2]||n,a=Number.isFinite(s.livePrice)?s.livePrice:n[4],r=Number.isFinite(s.livePrevClose)?s.livePrevClose:o[4],l=a-r,c=r?l/r*100:0,u=l>=0?"+":"";i.textContent=_(a),t.textContent=`${u}${_(l)} (${u}${c.toFixed(2)}%)`,t.className=`quote-change ${l>=0?"up":"down"}`,e.textContent=[s.name||s.symbol,s.spot?.feed||s.instrument?.exchange,s.instrument?.type].filter(Boolean).join(" \xB7 ")}function Yo(){let i=String(s.spot?.marketState||"").toLowerCase();if(i==="open")return{open:!0,label:"Market open \xB7 live spot"};if(i==="closed")return{open:!1,label:"Market closed \xB7 last spot"};let t=String(s.instrument?.type||"").toLowerCase(),e=new Date;if(t.includes("crypto"))return{open:!0,label:"Market open \xB7 24/7"};if(t.includes("stock")||t.includes("equity")||t.includes("etf")||t.includes("index"))try{let r=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:!1}).formatToParts(e),l=h=>r.find(m=>m.type===h)?.value||"",c=l("weekday"),u=Number(l("hour"))*60+Number(l("minute")),d=!["Sat","Sun"].includes(c)&&u>=570&&u<960;return{open:d,label:d?"Market open":"Market closed"}}catch{return{open:!1,label:"Market hours in ET"}}let n=e.getUTCDay(),o=e.getUTCHours(),a=!(n===6||n===5&&o>=22||n===0&&o<22);return{open:a,label:a?"Market open":"Market closed"}}function jo(){if(!s.candles.length)return{};let i=c=>c>1e12?c:c*1e3,t=s.candles.map(c=>[i(c[0]),c[4]]),e=t[t.length-1][1],n=t[t.length-1][0],o=864e5,a=c=>{let u=null;for(let[d,h]of t)if(d<=c)u=h;else break;return u},r=c=>{let u=a(c);return u?(e/u-1)*100:null},l=new Date(n).getUTCFullYear();return{"1W":r(n-7*o),"1M":r(n-30*o),"3M":r(n-91*o),"6M":r(n-182*o),YTD:r(Date.UTC(l,0,1)),"1Y":r(n-365*o)}}function Xo(i){return Number.isFinite(i)?`${i>=0?"+":""}${i.toFixed(2)}%`:"\u2014"}function xt(){if(!p("detail-symbol"))return;let i=s.instrument||{},t=s.symbol;p("detail-symbol").textContent=t,p("detail-name").textContent=s.name||i.name||t,p("detail-type").textContent=i.type||"Instrument",p("detail-avatar").textContent=t.replace(/[^A-Z0-9]/g,"").slice(0,3)||t.slice(0,3);let e=Yo(),n=p("detail-badge");n.textContent=e.label,n.classList.toggle("open",e.open);let o=s.candles[s.candles.length-1],a=s.candles[s.candles.length-2],r=s.overview?.symbol===t?s.overview:null,l=[];o&&(l.push(["Open",_(o[1])]),l.push(["High",_(o[2])]),l.push(["Low",_(o[3])]),l.push(["Prev close",Number.isFinite(s.livePrevClose)?_(s.livePrevClose):r?_(r.previousClose):a?_(a[4]):"\u2014"]),l.push(["Volume",$e(o[5])])),r&&(l.push(["52 wk high",_(r.high52)]),l.push(["52 wk low",_(r.low52)]),l.push(["Avg vol 30D",$e(r.avgVolume30)])),p("detail-stats").innerHTML=l.map(([h,m])=>`<div class="tv-stat"><span>${ft(h)}</span><span>${ft(m)}</span></div>`).join("");let c=r?.performance||jo(),u=["1W","1M","3M","6M","YTD","1Y"];p("detail-performance").innerHTML=u.map(h=>[h,c[h]]).map(([h,m])=>`<div class="tv-perf-item ${Number.isFinite(m)?m>=0?"up":"down":""}"><b>${ft(h)}</b><span>${Xo(m)}</span></div>`).join("");let d=s.lastSummary;if(d){let h=d.bias||"neutral";p("detail-technicals").innerHTML=`
      <div class="tv-signal-note">${d.buys} buy \xB7 ${d.sells} sell \xB7 ${d.neutrals} neutral</div>
      <span class="tv-tech-chip ${h}">${ft(d.label)}</span>
      <button class="tv-tech-link" type="button" data-tech-tab="summary">More</button>`}else p("detail-technicals").innerHTML='<span class="tv-tech-empty">Load data to run technicals.</span>'}function yn(){let i=s.settings.timezone||s.dataMeta?.timezone||"UTC",t="\u2014";try{let o=new Intl.DateTimeFormat("en-GB",{timeZone:i,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:!1}).formatToParts(new Date),a=r=>o.find(l=>l.type===r)?.value||"";t=`${a("hour")}:${a("minute")}:${a("second")}`}catch{t=new Date().toISOString().slice(11,19)}p("tv-clock").textContent=t;let e=s.settings.timezone?i.split("/").pop().replace(/_/g," "):`${(s.dataMeta?.timezone||"UTC").split("/").pop().replace(/_/g," ")}`;p("tv-tz").textContent=e;let n=p("tz-btn");n&&(n.title=`Timezone: ${i} \u2014 click to change`)}function ye(){let i=p("alert-list");if(i){if(i.innerHTML="",!s.alerts.length){let t=document.createElement("li");t.className="empty",t.textContent="No alerts yet. Create one with the Alert button.",i.appendChild(t);return}for(let t of s.alerts){let e=document.createElement("li");e.className=`alert-row${t.triggered?" triggered":""}`;let n=document.createElement("div");n.className="alert-row-main";let o=document.createElement("strong");o.textContent=`${t.symbol} ${t.direction==="above"?"\u2265":"\u2264"} ${_(t.price)}`;let a=document.createElement("span");a.textContent=t.triggered?"Triggered":"Watching for a cross while this page is open",n.append(o,a);let r=document.createElement("span");r.className=`alert-state${t.triggered?" on":""}`,r.textContent=t.triggered?"Done":"Live";let l=document.createElement("button");l.type="button",l.className="icon-btn",l.title="Delete alert",l.textContent="\xD7",l.addEventListener("click",()=>{s.alerts=s.alerts.filter(c=>c.id!==t.id),et(),ye()}),e.append(n,r,l),i.appendChild(e)}}}function Qn(){let i=p("alert-modal");i.hidden=!1,p("alert-symbol").textContent=s.symbol;let t=s.candles[s.candles.length-1];p("alert-price").value=t?Number(t[4].toFixed(E.precision)):"",p("alert-price").focus(),p("alert-price").select()}function Be(){p("alert-modal").hidden=!0}function _o(){let i=Number(p("alert-price").value);if(!Number.isFinite(i)||i<=0){p("alert-price").focus();return}s.alerts.unshift({id:_e(),symbol:s.symbol,price:i,direction:p("alert-direction").value==="below"?"below":"above",triggered:!1,createdAt:Date.now()}),s.alerts=s.alerts.slice(0,30),et(),Be(),ye(),ve("alerts");try{"Notification"in window&&Notification.permission==="default"&&Notification.requestPermission()}catch{}}function hi(){let i=s.candles[s.candles.length-1];if(!i)return;let t=i[4],e=null;for(let o of s.alerts){if(o.symbol!==s.symbol||o.triggered)continue;(o.direction==="above"?t>=o.price:t<=o.price)&&(o.triggered=!0,e=e||o)}if(!e)return;et(),ye();let n=`Alert: ${e.symbol} ${e.direction==="above"?"crossed above":"crossed below"} ${_(e.price)}`;At(n),setTimeout(()=>{p("chart-message").textContent===n&&Qt()},6e3);try{"Notification"in window&&Notification.permission==="granted"&&new Notification("PyView alert",{body:n})}catch{}}function Zt(){let i=s.replay;i&&(s.candles=i.full.slice(0,i.index+1),E.setData(s.candles,{...i.meta,intervalLabel:st(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(qe()),at(),Ut(),Wt(),Ft(),xt(),p("replay-label").textContent=`Replay ${i.index+1}/${i.full.length}`,p("replay-play").textContent=i.playing?"\u23F8":"\u25B6",mt(`Replay \xB7 ${st()} \xB7 ${i.index+1}/${i.full.length} bars`))}function qo(){if(s.candles.length<30){At("Load more bars before starting a replay.");return}s.replay={full:s.candles.slice(),meta:s.dataMeta,index:Math.max(20,Math.floor(s.candles.length*.55)),playing:!1,timer:null},p("replay-bar").hidden=!1,Zt()}function te(i=!0){let t=s.replay;t&&(clearInterval(t.timer),s.replay=null,p("replay-bar").hidden=!0,p("replay-btn").classList.remove("active"),i&&(s.candles=t.full,s.dataMeta=t.meta,E.setData(t.full,{...t.meta,intervalLabel:st(),name:s.name,exchange:s.instrument?.exchange||"",type:s.instrument?.type||""},{preserveView:!1}),E.setDrawings(qe()),at(),Ut(),Wt(),Ft(),xt(),mt(`${t.full.length} bars \xB7 ${st()} \xB7 ${be()}`)))}function Zo(){let i=s.replay;if(i){if(i.playing){clearInterval(i.timer),i.playing=!1,Zt();return}i.index>=i.full.length-1||(i.playing=!0,i.timer=setInterval(()=>{s.replay&&(i.index<i.full.length-1?(i.index+=1,Zt()):(clearInterval(i.timer),i.playing=!1,Zt()))},650),Zt())}}function Go(){let i=s.replay;!i||i.index>=i.full.length-1||(i.index+=1,Zt())}function En(){p("undo-btn").disabled=!s.undoStack.length,p("redo-btn").disabled=!s.redoStack.length}function pi(i,t){s.applyingHistory=!0,Array.isArray(t)&&t.length?s.drawings[i]=t:delete s.drawings[i],s.applyingHistory=!1,(i===Jt()||i===kn())&&ci(),Ln(),En()}function fi(){let i=s.undoStack.pop();i&&(s.redoStack.push({key:i.key,list:s.drawings[i.key]||[]}),pi(i.key,i.list))}function vn(){let i=s.redoStack.pop();i&&(s.undoStack.push({key:i.key,list:s.drawings[i.key]||[]}),pi(i.key,i.list))}function Ge(){let i=p("interval-buttons");i.innerHTML="";let t=new Set(s.settings.favouriteIntervals||[]);for(let e of s.meta?.intervals||[]){let n=document.createElement("div");n.className="menu-row";let o=document.createElement("button");o.type="button",o.className=`seg${e.id===s.interval?" active":""}`,o.textContent=e.label,o.addEventListener("click",()=>gi(e.id));let a=document.createElement("button");a.type="button",a.className=`fav-star${t.has(e.id)?" active":""}`,a.textContent=t.has(e.id)?"\u2605":"\u2606",a.title=t.has(e.id)?"Remove from favourites":"Pin to the top bar",a.setAttribute("aria-label",`${a.title}: ${e.label}`),a.addEventListener("click",r=>{r.stopPropagation(),Jo(e.id)}),n.append(o,a),i.appendChild(n)}Ko(),p("interval-label").textContent=st(),Ke()}function Ko(){let i=p("timeframe-bar");if(!i)return;let t=s.meta?.intervals||[],e=(s.settings.favouriteIntervals||[]).filter(n=>t.some(o=>o.id===n));i.innerHTML="";for(let n of e){let o=t.find(r=>r.id===n),a=document.createElement("button");a.type="button",a.className=`timeframe-chip${n===s.interval?" active":""}`,a.textContent=o.label,a.title=`${o.label} bars`,a.addEventListener("click",()=>gi(n)),i.appendChild(a)}}function Jo(i){let t=s.settings.favouriteIntervals||[],e=t.includes(i)?t.filter(n=>n!==i):[...t,i];e.length&&(s.settings.favouriteIntervals=e,et(),Ge())}function Ke(){p("charttype-label").textContent=po[s.settings.chartType]||"Candles";for(let i of document.querySelectorAll("#charttype-menu [data-charttype]"))i.classList.toggle("active",i.dataset.charttype===s.settings.chartType)}function Je(){let i=s.meta?.intervals.find(e=>e.id===s.interval),t=p("range-buttons");t.innerHTML="";for(let e of i?.ranges||[]){let n=document.createElement("button");n.type="button",n.className=`seg${e.id===s.range?" active":""}`,n.textContent=e.label,n.addEventListener("click",()=>Qo(e.id)),t.appendChild(n)}}function mi(i){for(let t of xo)if(i.ranges.some(e=>e.id===t))return t;return i.ranges[i.ranges.length-1]?.id}function gi(i){if(p("interval-menu").hidden=!0,s.interval===i)return;let t=s.meta?.intervals.find(e=>e.id===i);t&&(s.replay&&te(!1),s.interval=i,Xe.has(i)&&!s.settings.live&&(s.settings.live=!0),t.ranges.some(e=>e.id===s.range)||(s.range=mi(t)),Ge(),Je(),et(),we(),Ht())}function Qo(i){s.range!==i&&(s.replay&&te(!1),s.range=i,Je(),et(),Ht())}function ts(){let i=Rt.find(t=>t.id===Ot);return{id:Ot,sourceId:Ot,name:i?.name||"Volume",pane:i?.pane||"separate",code:i?.code||"",allowEmpty:!0,inputs:{},hidden:!1}}function at(){s.errors=new Map,s.results=[];let i=s.active.find(n=>n.id===Ot);if(E.setVolumeVisible(!!(i&&!i.hidden)),!s.candles.length){E.setIndicators([]),pe(),wt();return}let t=ge(s.candles),e=[];for(let n of s.active){if(n.id===Ot)continue;let o=Rt.find(r=>r.id===(n.sourceId||n.id)),a=re({...n,allowEmpty:n.allowEmpty??o?.allowEmpty},t,n.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(a.id=n.id,is(a,n.styles),s.results.push(a),!a.ok){s.errors.set(n.id,a.error);continue}n.hidden||e.push(a)}E.setIndicators(e),pe(),wt()}function es(i){s.active.some(t=>t.id===i.id)||(s.active.push({id:i.id,sourceId:i.sourceId||i.id,name:i.name,pane:i.pane,code:i.code,allowEmpty:i.allowEmpty,inputs:{},hidden:!1}),et(),at(),ne(),ve("indicators"))}function An(i){s.active=s.active.filter(t=>t.id!==i),s.expanded.delete(i),ee===i&&ue(),et(),at(),ne()}function bi(i){let t=s.active.find(e=>e.id===i);t&&(t.hidden=!t.hidden,et(),at())}function he(i,t,e,n="number"){let o=s.active.find(a=>a.id===i);o&&(o.inputs=o.inputs||{},n==="bool"?o.inputs[t]=!!e:n==="string"?o.inputs[t]=String(e):e===""||!Number.isFinite(Number(e))?delete o.inputs[t]:o.inputs[t]=Number(e),et(),at())}var ee=null;function ns(i){let t=s.results.find(o=>o.id===i);if(t?.ok&&t.inputs?.length)return t.inputs;let e=s.active.find(o=>o.id===i);if(!e||!s.candles.length)return[];let n=re({...e,allowEmpty:!0},ge(s.candles),e.inputs||{},{meta:s.dataMeta||{},precision:E.precision});return n.ok?n.inputs:[]}function Oe(){let i=p("indicator-modal-body");i.innerHTML="";let t=s.active.find(r=>r.id===ee);if(!t)return;p("indicator-modal-title").textContent=t.name;let e=ns(t.id),n=s.results.find(r=>r.id===t.id);if(!e.length){let r=document.createElement("p");r.className="panel-note",r.textContent="This indicator has no editable inputs.",i.appendChild(r)}let o=document.createElement("div");o.className="indicator-modal-grid";for(let r of e){let l=document.createElement("label");l.className="indicator-modal-field";let c=document.createElement("span");c.textContent=r.label;let u=t.inputs?.[r.label];if(r.type==="bool"){let d=document.createElement("input");d.type="checkbox",d.checked=!!(u??r.default),d.addEventListener("change",()=>{he(t.id,r.label,d.checked,"bool"),Oe()}),l.classList.add("switch-row"),l.append(c,d)}else{let d=document.createElement("input");d.type=r.type==="string"?"text":"number",d.type==="number"&&(d.step="any"),d.value=u??r.default??"";let h=()=>{he(t.id,r.label,d.value,r.type),Oe()};d.addEventListener("change",h),d.addEventListener("keydown",m=>{m.key==="Enter"&&h()}),l.append(c,d)}o.appendChild(l)}e.length&&i.appendChild(o),os(i,t,n);let a=document.createElement("p");a.className="panel-note",a.textContent="Changes apply to the chart immediately and are saved with the workspace.",i.appendChild(a)}function yi(i){return i?.styles&&typeof i.styles=="object"?i.styles:{}}function is(i,t){if(!i?.ok||!t)return i;for(let n of i.plots||[]){let o=t[n.title];if(!o||typeof o!="object")continue;n.type==="histogram"?($t(o.colorUp)&&(n.colorUp=o.colorUp),$t(o.colorDown)&&(n.colorDown=o.colorDown)):$t(o.color)&&(n.color=o.color);let a=Number(o.width);Number.isFinite(a)&&(n.width=Math.min(Math.max(a,.5),8))}let e=t["*"];if(e&&typeof e=="object"){let n=$t(e.color)?e.color:null,o=Number(e.width),a=Number.isFinite(o)?Math.min(Math.max(o,.5),8):null;for(let r of i.boxes||[])n&&(r.color=n,r.border&&(r.border=n)),a!=null&&(r.borderWidth=a);for(let r of i.lines||[])n&&(r.color=n),a!=null&&(r.width=a);for(let r of i.levels||[])n&&(r.color=n)}return i}function ti(i,t,e,n){let o=s.active.find(l=>l.id===i);if(!o)return;let a={...yi(o)},r={...a[t]||{}};if(e==="width"){let l=Number(n);if(!Number.isFinite(l))return;r.width=Math.min(Math.max(l,.5),8)}else if($t(n))r[e]=n;else return;a[t]=r,o.styles=a,et(),at(),Oe()}function os(i,t,e){if(!e?.ok)return;let n=Array.isArray(e.plots)?e.plots:[],o=Array.isArray(e.boxes)?e.boxes:[],a=Array.isArray(e.lines)?e.lines:[],r=Array.isArray(e.levels)?e.levels:[];if(!n.length&&!o.length&&!a.length&&!r.length)return;let l=document.createElement("div");l.className="indicator-style-head",l.textContent=n.length?"Plots":"Lines & boxes",i.appendChild(l);let c=document.createElement("div");c.className="indicator-modal-grid";let u=yi(t),d=(f,v)=>{let g=document.createElement("label");g.className="indicator-modal-field";let y=document.createElement("span");y.textContent=f,g.append(y,v),c.appendChild(g)},h=(f,v,g,y)=>{let b=document.createElement("input");b.type="color",b.value=$t(y)?y:"#4c9aff",b.addEventListener("change",()=>ti(t.id,f,g,b.value)),d(v,b)},m=(f,v,g)=>{let y=document.createElement("input");y.type="number",y.step="0.1",y.min="0.5",y.max="8",y.value=String(g),y.addEventListener("change",()=>ti(t.id,f,"width",y.value)),d(v,y)};for(let f of n){let v=u[f.title]||{};if(f.type==="histogram"){h(f.title,`${f.title} up`,"colorUp",v.colorUp||f.colorUp),h(f.title,`${f.title} down`,"colorDown",v.colorDown||f.colorDown);continue}h(f.title,f.title,"color",v.color||f.color),m(f.title,`${f.title} width`,v.width??f.width??1.5)}if(!n.length){let f=u["*"]||{},v=o[0]||r[0]||a[0]||{};h("*","Color","color",f.color||v.color),m("*","Line width",f.width??a[0]?.width??o[0]?.borderWidth??1)}i.appendChild(c)}function wn(i){let t=s.active.find(e=>e.id===i);t&&(ee=i,p("indicator-modal-visible").checked=!t.hidden,Oe(),p("indicator-modal").hidden=!1)}function ue(){ee=null,p("indicator-modal").hidden=!0}var Et=null,ss=[{key:"entry",label:"Entry price"},{key:"target",label:"Profit level"},{key:"stop",label:"Stop level"}],as=[{key:"accountSize",label:"Account size",digits:2},{key:"riskPercent",label:"Risk %",digits:2},{key:"lotSize",label:"Lot size",digits:4},{key:"leverage",label:"Leverage",digits:2},{key:"qtyPrecision",label:"QTY precision",digits:0}];function vi(i){return i?i.type==="longpos"?"Long position":i.type==="shortpos"?"Short position":i.type==="frvp"?"Fixed range volume profile":i.type==="hline"?"Horizontal line":i.type==="trendline"?"Trend line":i.type==="rect"?"Rectangle":i.type==="fib"?"Fib retracement":i.type==="measure"?"Measure":"Drawing":"Object"}function wi(){let i=p("drawing-modal-body"),t=Et?E.getDrawing(Et):null;if(i.innerHTML="",!t)return;p("drawing-modal-title").textContent=vi(t);let e=t.type==="longpos"||t.type==="shortpos",n=e?E.positionLevels(t):null,o=e?E.positionSettings(t):null,a=t.settings||{},r=document.createElement("div");r.className="indicator-modal-grid";let l=g=>{E.updateDrawing(t.id,g),wi()},c=(g,y,b="indicator-modal-field")=>{let w=document.createElement("label");w.className=b;let x=document.createElement("span");x.textContent=g,w.append(x,y),r.appendChild(w)},u=(g,y,b,w)=>{let x=document.createElement("input");x.type="number",x.step=b,x.value=y,x.addEventListener("change",()=>w(x.value)),x.addEventListener("keydown",C=>{C.key==="Enter"&&w(x.value)}),c(g,x)},d=(g,y,b)=>{let w=document.createElement("input");w.type="text",w.value=y,w.addEventListener("change",()=>b(w.value)),w.addEventListener("keydown",x=>{x.key==="Enter"&&b(w.value)}),c(g,w)},h=(g,y,b)=>{let w=document.createElement("input");w.type="checkbox",w.checked=y,w.addEventListener("change",()=>b(w.checked)),c(g,w,"indicator-modal-field switch-row")},m=(g,y,b,w)=>{let x=document.createElement("select");for(let[C,M]of b){let k=document.createElement("option");k.value=C,k.textContent=M,x.appendChild(k)}x.value=y,x.addEventListener("change",()=>w(x.value)),c(g,x)},f=(g,y,b)=>{let w=document.createElement("input");w.type="color",w.value=y,w.addEventListener("change",()=>b(w.value)),c(g,w,"indicator-modal-field color-field")};if(e&&n&&o){let g=Number.isFinite(E.precision)?E.precision:5;for(let b of ss){let w=n[b.key];u(b.label,Number.isFinite(w)?w.toFixed(g):"","any",x=>l({levels:{[b.key]:Number(x)}}))}for(let b of as)u(b.label,String(o[b.key]??""),String(1/10**b.digits),w=>l({settings:{[b.key]:Number(w)}}));f("Profit color",a.profitColor||s.settings.upColor,b=>l({settings:{profitColor:b}})),f("Loss color",a.lossColor||s.settings.downColor,b=>l({settings:{lossColor:b}})),f("Entry line color",a.entryColor||"#dfe4ee",b=>l({settings:{entryColor:b}})),u("Line width",String(a.lineWidth??1),"0.1",b=>l({settings:{lineWidth:Math.max(.5,Math.min(8,Number(b)||1))}})),h("Show labels",a.showLabels!==!1,b=>l({settings:{showLabels:b}}));let y=E.positionMetrics(t);if(y){let b=document.createElement("p");b.className="panel-note",b.textContent=`Qty ${y.qty.toFixed(y.settings.qtyPrecision)} \xB7 risk/reward 1:${y.rr.toFixed(2)} \xB7 target ${y.pnlAt(y.levels.target)>=0?"+":""}${y.pnlAt(y.levels.target).toFixed(2)}`,i.appendChild(r),i.appendChild(b);return}}if(t.type==="frvp"){let g=E.frvpSettings(t);u("Rows",String(g.rows),"1",w=>l({settings:{rows:Math.max(4,Math.min(200,Number(w)||24))}})),u("Value area %",String(g.valueArea),"1",w=>l({settings:{valueArea:Math.max(10,Math.min(95,Number(w)||70))}})),m("Placement",g.placement==="left"?"left":"right",[["right","Right"],["left","Left"]],w=>l({settings:{placement:w}})),u("Width %",String(g.width),"1",w=>l({settings:{width:Math.max(5,Math.min(100,Number(w)||100))}})),h("Show POC",g.showPoc!==!1,w=>l({settings:{showPoc:w}})),h("Show value area",g.showValueArea!==!1,w=>l({settings:{showValueArea:w}})),h("Show level labels",g.showLabels!==!1,w=>l({settings:{showLabels:w}})),h("Show traded volume",g.showValues===!0,w=>l({settings:{showValues:w}})),f("Profile color",g.profileColor,w=>l({settings:{profileColor:w}})),f("POC color",g.pocColor,w=>l({settings:{pocColor:w}})),f("Value area color",g.vaColor,w=>l({settings:{vaColor:w}})),i.appendChild(r);let y=E.volumeProfile(t);if(y){let w=document.createElement("p");w.className="panel-note",w.textContent=`POC ${y.pocPrice.toFixed(E.precision)} \xB7 VAH ${y.vah.toFixed(E.precision)} \xB7 VAL ${y.val.toFixed(E.precision)} \xB7 ${Math.round(y.total).toLocaleString("en-US")} traded`,i.appendChild(w)}let b=document.createElement("p");b.className="panel-note",b.textContent="Drag the left or right edge on the chart to change the profiled range; drag the body to move it.",i.appendChild(b);return}if(!e){f("Color",a.color||"#f0b90b",b=>l({settings:{color:b}})),u("Line width",String(a.lineWidth??1.4),"0.1",b=>l({settings:{lineWidth:Math.max(.5,Math.min(8,Number(b)||1.4))}})),m("Line style",a.lineStyle||"solid",[["solid","Solid"],["dashed","Dashed"],["dotted","Dotted"]],b=>l({settings:{lineStyle:b}}));let g=Number.isFinite(E.precision)?E.precision:5,y=t.p1||{};if(u("Start price",Number.isFinite(y.price)?y.price.toFixed(g):"","any",b=>l({points:{p1:{price:Number(b)}}})),u("Start bar index",String(Math.round(Number(y.index)||0)),"1",b=>l({points:{p1:{index:Number(b)}}})),t.p2){let b=t.p2;u("End price",Number.isFinite(b.price)?b.price.toFixed(g):"","any",w=>l({points:{p2:{price:Number(w)}}})),u("End bar index",String(Math.round(Number(b.index)||0)),"1",w=>l({points:{p2:{index:Number(w)}}}))}}t.type==="fib"&&(d("Levels (0\u20131, comma separated)",E.fibLevels(t).join(", "),g=>{let y=String(g).split(/[,\s]+/).map(Number).filter(b=>Number.isFinite(b)&&b>=0&&b<=1);l({settings:{levels:y.length?y:null}})}),h("Show level prices",a.showLabels!==!1,g=>l({settings:{showLabels:g}}))),i.appendChild(r);let v=document.createElement("p");v.className="panel-note",v.textContent=e?"Drag the entry, target and stop lines on the chart, or type exact prices here.":"Drag an endpoint handle to stretch the drawing, drag its body to move it, or type exact prices and bar indexes here.",i.appendChild(v)}function Ue(i){let t=E.getDrawing(i);t&&(Et=i,p("drawing-modal-lock").checked=!!t.locked,wi(),p("drawing-modal").hidden=!1)}function Ie(){Et=null,p("drawing-modal").hidden=!0}function pe(){let i=p("active-list"),t=s.active.filter(e=>e.hidden).length;if(p("active-count").textContent=`${s.active.length}${t?` (${t} hidden)`:""}`,i.innerHTML="",!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators yet. Add one from the library.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(g=>g.id===e.id),o=s.errors.get(e.id),a=s.expanded.has(e.id),r=document.createElement("li");r.className=`active-item${o?" error":""}`;let l=document.createElement("div");l.className="active-row";let c=document.createElement("div");c.className="list-main";let u=document.createElement("span");u.className="list-name",u.textContent=e.name;let d=document.createElement("span");d.className="list-meta",o?(d.textContent=o,d.style.color="#ff8f8c"):d.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}`,c.append(u,d),c.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),pe()});let h=document.createElement("div");h.className="active-controls";let m=document.createElement("button");m.type="button",m.className=`icon-btn tiny${e.hidden?"":" active"}`,m.title=e.hidden?"Show indicator":"Hide indicator",m.textContent=e.hidden?"\u25CB":"\u25C9",m.addEventListener("click",()=>bi(e.id));let f=document.createElement("button");f.type="button",f.className=`icon-btn tiny${a?" active":""}`,f.title="Indicator settings",f.textContent=a?"\u25BE":"\u25B8",f.addEventListener("click",()=>{s.expanded.has(e.id)?s.expanded.delete(e.id):s.expanded.add(e.id),pe()});let v=document.createElement("button");if(v.type="button",v.className="icon-btn tiny",v.title="Remove indicator",v.textContent="\xD7",v.addEventListener("click",()=>An(e.id)),h.append(m,f,v),l.append(c,h),r.appendChild(l),a){let g=document.createElement("div");g.className="active-settings";let y=n?.ok?n.inputs:[];if(y.length)for(let b of y){let w=document.createElement("label");w.className="indicator-input";let x=document.createElement("span");x.textContent=b.label;let C=e.inputs?.[b.label];if(b.type==="bool"){let M=document.createElement("input");M.type="checkbox",M.checked=!!(C??b.default),M.addEventListener("change",()=>he(e.id,b.label,M.checked,"bool")),x.prepend(M),w.appendChild(x)}else if(b.type==="string"){let M=document.createElement("input");M.type="text",M.value=C??b.default??"",M.addEventListener("change",()=>he(e.id,b.label,M.value,"string")),w.append(x,M)}else{let M=document.createElement("input");M.type="number",M.step="any",M.value=C??b.default??"",M.addEventListener("change",()=>he(e.id,b.label,M.value)),w.append(x,M)}g.appendChild(w)}else{let b=document.createElement("div");b.className="active-empty-settings",b.textContent="This script has no editable inputs.",g.appendChild(b)}r.appendChild(g)}i.appendChild(r)}}function wt(){rs(),ls()}function Kt(i,t,e){let n=document.createElement("button");return n.type="button",n.className="icon-btn tiny",n.title=t,n.textContent=i,n.addEventListener("click",e),n}function rs(){let i=p("objects-indicator-list");if(!i)return;i.innerHTML="";let t=p("objects-indicator-count");if(t&&(t.textContent=String(s.active.length)),!s.active.length){let e=document.createElement("li");e.className="empty",e.textContent="No indicators on the chart.",i.appendChild(e);return}for(let e of s.active){let n=s.results.find(d=>d.id===e.id),o=n?.ok&&n.plots?.length||0,a=document.createElement("li");a.className="list-item object-row";let r=document.createElement("div");r.className="list-main";let l=document.createElement("span");l.className="list-name",l.textContent=e.name;let c=document.createElement("span");c.className="list-meta",c.textContent=`${e.pane==="separate"?"Separate pane":"Price overlay"}${e.hidden?" \xB7 hidden":""}${o?` \xB7 ${o} plot${o===1?"":"s"}`:""}`,r.append(l,c),r.addEventListener("click",()=>wn(e.id));let u=document.createElement("div");u.className="list-actions",u.append(Kt(e.hidden?"\u25CB":"\u25C9","Show or hide indicator",()=>bi(e.id)),Kt("\u22EF","Indicator settings",()=>wn(e.id)),Kt("\xD7","Remove indicator",()=>An(e.id))),a.append(r,u),i.appendChild(a)}}function ls(){let i=p("objects-drawing-list");if(!i)return;i.innerHTML="";let t=E.getDrawings(),e=p("objects-drawing-count");if(e&&(e.textContent=String(t.length)),!t.length){let n=document.createElement("li");n.className="empty",n.textContent="No drawings on this chart.",i.appendChild(n);return}for(let n of t){let o=document.createElement("li");o.className=`list-item object-row${n.locked?" locked":""}`;let a=document.createElement("div");a.className="list-main";let r=document.createElement("span");r.className="list-name",r.textContent=vi(n);let l=document.createElement("span");l.className="list-meta",l.textContent=n.locked?"Locked \xB7 open to edit properties":"Tap to edit",a.append(r,l),a.addEventListener("click",()=>{E.selectDrawing(n.id),Ue(n.id)});let c=document.createElement("div");c.className="list-actions",c.append(Kt(n.locked?"\u{1F512}":"\u{1F513}",n.locked?"Unlock drawing":"Lock drawing",()=>{E.setDrawingLocked(n.id,!n.locked),wt()}),Kt("\u29C9","Duplicate drawing",()=>{let u=E.duplicateDrawing(n.id);u&&Ue(u),wt()}),Kt("\xD7","Remove drawing",()=>{E.removeDrawing(n.id),wt()})),o.append(a,c),i.appendChild(o)}}function cs(){return[...Rt.map(i=>({...i,custom:!1})),...s.customs.map(i=>({...i,custom:!0}))]}function ne(){let i=p("library-list");i.innerHTML="";for(let t of cs()){let e=s.active.some(u=>u.id===t.id),n=document.createElement("li");n.className="list-item";let o=document.createElement("div");o.className="list-main";let a=document.createElement("span");a.className="list-name",a.textContent=t.name;let r=document.createElement("span");r.className="list-meta",r.textContent=`${t.custom?"Custom script":"Built-in"} \xB7 ${t.pane==="separate"?"separate pane":"on price"}`,o.append(a,r);let l=document.createElement("div");if(l.className="list-actions",t.custom){let u=document.createElement("button");u.type="button",u.className="btn small ghost",u.textContent="Edit",u.addEventListener("click",()=>Ci(t)),l.appendChild(u);let d=document.createElement("button");d.type="button",d.className="icon-btn",d.title="Delete script",d.textContent="\xD7",d.addEventListener("click",()=>us(t)),l.appendChild(d)}let c=document.createElement("button");c.type="button",c.className="btn small",c.textContent=e?"Added":"Add",c.disabled=e,c.addEventListener("click",()=>es(t)),l.appendChild(c),n.append(o,l),i.appendChild(n)}}function us(i){let t=s.active.some(e=>e.id===i.id);t&&!window.confirm(`"${i.name}" is on the chart. Remove it everywhere?`)||(s.customs=s.customs.filter(e=>e.id!==i.id),di(),t&&(s.active=s.active.filter(e=>e.id!==i.id),et(),at()),s.editingId===i.id&&Si(),ne())}function fe(){let i=p("indicator-code").value;p("code-highlight").innerHTML=ds(i)||" ";let t=i.split(`
`).length,e=[];for(let n=1;n<=t;n++)e.push(n);p("line-numbers").textContent=e.join(`
`),xi()}function xi(){let i=p("indicator-code"),t=p("code-highlight");t.scrollTop=i.scrollTop,t.scrollLeft=i.scrollLeft,p("line-numbers").scrollTop=i.scrollTop}var ei=/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|if|else|for|while|true|false|null|new|throw|typeof|of|in|break|continue)\b)|(\b(?:candles|ta|input|plot|area|histogram|levels|hline|indicator|marker)\b)|(\b(?:sma|ema|wma|rma|rsi|stdev|bbands|macd|atr|adx|obv|highest|lowest|donchian|supertrend|vwap|stochastic|roc|change|crossover|crossunder|add|subtract|multiply|scale|last)\b)/g;function ds(i){let t="",e=0;ei.lastIndex=0;let n;for(;n=ei.exec(i);){t+=ft(i.slice(e,n.index));let o=n[1]?"tok-com":n[2]?"tok-str":n[3]?"tok-num":n[4]?"tok-kw":n[5]?"tok-api":"tok-fn";t+=`<span class="${o}">${ft(n[0])}</span>`,e=n.index+n[0].length}return t+=ft(i.slice(e)),t}function Ci(i=null){s.editingId=i?.id??null,p("editor").classList.add("open"),p("editor-title").textContent=i?"Edit script":"New script",p("indicator-name").value=i?.name??"My indicator",p("indicator-pane").value=i?.pane==="separate"?"separate":"overlay",p("indicator-code").value=i?.code??ln,p("editor-error").hidden=!0,fe(),p("editor").scrollIntoView({block:"nearest"})}function Si(){s.editingId=null,p("editor").classList.remove("open"),p("editor-error").hidden=!0}function hs(){return{id:s.editingId||`custom:${_e()}`,name:(p("indicator-name").value||"Untitled indicator").trim(),pane:p("indicator-pane").value==="separate"?"separate":"overlay",code:p("indicator-code").value,inputs:{}}}function ni(i){let t=p("editor-error");t.hidden=!1,t.textContent=i}function xn(i){if(!s.candles.length){ni("Load chart data before running an indicator.");return}let t=hs(),e=re(t,ge(s.candles),t.inputs||{},{meta:s.dataMeta||{},precision:E.precision});if(!e.ok){ni(e.error);return}if(p("editor-error").hidden=!0,i){let a=s.customs.find(l=>l.id===t.id),r={id:t.id,name:t.name,pane:t.pane,code:t.code};a?Object.assign(a,r):s.customs.push(r),s.editingId=t.id,di(),ne()}else s.editingId||(s.editingId=t.id);let n=s.active.findIndex(a=>a.id===t.id),o={id:t.id,sourceId:t.id,name:t.name,pane:t.pane,code:t.code,inputs:s.active[n]?.inputs||{},hidden:s.active[n]?.hidden||!1};n>=0?s.active[n]=o:s.active.push(o),et(),at(),ne(),mt(`Applied "${t.name}"`)}function ps(i){let t=p("indicator-code"),e=t.selectionStart,n=t.selectionEnd,o=t.value.slice(0,e),a=t.value.slice(n),r=o&&!o.endsWith(`
`)?`
`:"";t.value=`${o}${r}${i}${a}`;let l=e+r.length+i.length;t.selectionStart=t.selectionEnd=l,t.focus(),fe()}var fs={input:`const length = input.number('Length', 14)
`,plot:`plot(ta.sma(candles.close, 20), { title: 'SMA 20', color: '#f2c14e', width: 2 })
`,histogram:`histogram(ta.macd(candles.close).histogram, { title: 'Histogram' })
`,levels:`levels([30, 70])
`,marker:`marker(candles.close.length - 1, { text: 'signal', color: '#26a69a', position: 'below' })
`},ms={currency:"FOREX",forex:"FOREX",commodity:"COMMODITIES",futures:"COMMODITIES",index:"INDICES",cryptocurrency:"CRYPTO",crypto:"CRYPTO",equity:"STOCKS",etf:"STOCKS"},gs=["FOREX","COMMODITIES","INDICES","CRYPTO","STOCKS","OTHER"];function bs(i){return ms[String(i.type||"").toLowerCase()]||"OTHER"}var ys=["Popular","Forex","Commodities","Stocks","NSE Kenya","Indices","Futures","ETFs","Crypto"],me="Popular";function We(){let i=p("search-overlay");i.hidden=!1;let t=p("symbol-input");t.value="",t.focus(),Ve(me)}function He(){p("search-overlay").hidden=!0,Ms()}function vs(){let i=p("symbol-input"),t=p("search-results");i.addEventListener("input",()=>{clearTimeout(s.searchTimer);let n=i.value.trim();if(!n){Ve(me);return}s.searchTimer=setTimeout(()=>Cs(n),160)}),i.addEventListener("focus",()=>{i.value.trim()||Ve(me)}),i.addEventListener("keydown",n=>{if(n.key==="ArrowDown"||n.key==="ArrowUp"){if(n.preventDefault(),!s.searchResults.length)return;let o=n.key==="ArrowDown"?1:-1;s.searchIndex=(s.searchIndex+o+s.searchResults.length)%s.searchResults.length,Ss()}else if(n.key==="Enter"){if(n.preventDefault(),!i.value.trim()&&s.searchIndex<0)return;let o=ws();o?Ye(o):ks()}else n.key==="Escape"&&He()}),p("search-overlay").addEventListener("mousedown",n=>{n.target===p("search-overlay")&&He()}),t.addEventListener("mousedown",n=>{let o=n.target.closest(".search-item");if(!o)return;n.preventDefault();let a=s.searchResults[Number(o.dataset.index)];a&&Ye(a)});let e=()=>{document.visibilityState==="hidden"&&St()};document.addEventListener("visibilitychange",e),window.addEventListener("pagehide",()=>St())}function ws(){if(s.searchIndex>=0)return s.searchResults[s.searchIndex];let i=p("symbol-input").value.trim().toUpperCase();return i&&s.searchResults.find(e=>{let n=String(e.symbol||"").toUpperCase();return n===i||n===`${i}=X`||n.replace(/=X$/,"")===i})||s.searchResults[0]}function Ve(i){me=i,s.searchToken+=1;let t=s.meta?.instruments?.length?s.meta.instruments:Ee,e=s.meta?.popular?.length?s.meta.popular:Ae;s.searchResults=i==="Popular"?e.map(n=>({...n,type:n.type||""})):t.filter(n=>n.category===i),s.searchIndex=-1,xs(),Cn(s.searchResults,`No ${i} symbols available.`)}function xs(){let i=p("search-categories");if(!i)return;let t=new Set((s.meta?.categories||[]).filter(Boolean)),e=ys.filter(n=>n==="Popular"||t.has(n));for(let n of s.meta?.categories||[])n&&!e.includes(n)&&e.push(n);i.innerHTML="";for(let n of e){let o=document.createElement("button");o.type="button",o.className="search-cat",o.textContent=n,o.classList.toggle("active",n===me),o.addEventListener("click",()=>{p("symbol-input").value="",Ve(n)}),i.appendChild(o)}}async function Cs(i){let t=Vn(i),e=++s.searchToken;s.searchResults=t,s.searchIndex=-1,Cn(t,`No matches for \u201C${i}\u201D`);try{let n=await zt(`/api/search?q=${encodeURIComponent(i)}`);if(e!==s.searchToken||p("symbol-input").value.trim()!==i)return;let o=[...t],a=new Set(t.map(r=>r.symbol));for(let r of n.results||[])!r||!r.symbol||a.has(String(r.symbol).toUpperCase())||(a.add(String(r.symbol).toUpperCase()),o.push(r));s.searchResults=o,s.searchIndex=-1,Cn(o,`No matches for \u201C${i}\u201D`)}catch{}}function Cn(i,t){let e=p("search-results");if(e.innerHTML="",!i.length){let r=document.createElement("div");r.className="search-empty",r.textContent=t,e.appendChild(r),e.hidden=!1;return}let n=new Map;i.forEach((r,l)=>{let c=bs(r);n.has(c)||n.set(c,[]),n.get(c).push({result:r,index:l})});let o=p("symbol-input").value.trim(),a=gs.filter(r=>n.has(r));if(o){let r=l=>Math.min(...n.get(l).map(c=>c.index));a.sort((l,c)=>r(l)-r(c))}for(let r of a){let l=n.get(r),c=document.createElement("div");c.className="search-group",c.textContent=r,e.appendChild(c);for(let{result:u,index:d}of l){let h=document.createElement("div");h.className="search-item",h.dataset.index=String(d);let m=document.createElement("span");m.className="search-symbol",m.textContent=u.symbol,String(u.symbol).toUpperCase()===s.symbol&&(m.textContent=`${u.symbol} \u2713`);let f=document.createElement("span");f.className="search-name",f.textContent=u.name||"";let v=document.createElement("span");if(v.className="search-exchange",v.textContent=u.exchange||"",u.type){let g=document.createElement("span");g.className="search-type",g.textContent=u.type,v.appendChild(g)}h.append(m,f,v),e.appendChild(h)}}e.hidden=!1,e.scrollTop=0}function Ss(){[...document.querySelectorAll(".search-item")].forEach((t,e)=>{t.classList.toggle("active",e===s.searchIndex),e===s.searchIndex&&t.scrollIntoView({block:"nearest"})})}function Ms(){p("search-results").hidden=!0,s.searchResults=[],s.searchIndex=-1}function ks(){let i=p("symbol-input").value.trim().toUpperCase();if(!Gt.test(i)){At("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.",!0);return}Ye({symbol:i,name:i})}function Ye(i){if(!i||!i.symbol)return;let t=String(i.symbol).toUpperCase();if(!Gt.test(t)){At("Enter a valid ticker symbol, e.g. AAPL, BTC-USD or ^GSPC.",!0);return}s.replay&&te(!1),s.symbol=t,s.name=i.name||s.symbol,s.instrument={symbol:s.symbol,name:s.name,exchange:i.exchange||"",type:i.type||""},s.overview=null,s.spot=null,p("symbol-input").value=s.symbol,He(),Ze(),et(),we(),Ht()}function ve(i){s.tab=i;for(let t of document.querySelectorAll(".tab"))t.classList.toggle("active",t.dataset.tab===i);for(let t of document.querySelectorAll(".tab-pane"))t.classList.toggle("active",t.dataset.pane===i);i==="watchlist"&&(ie(),je()),i==="summary"&&Wt(),i==="alerts"&&ye(),i==="objects"&&wt(),et()}function Ls(){if(!s.candles.length)return null;let i=ge(s.candles),t=i.close,e=ct(t),n=ct(en(t,14)),o=nn(t,12,26,9),a=ct(o.line),r=ct(o.signal),l=an(i.high,i.low,t,14,3,3),c=ct(l.k),u=ct(qt(t,20)),d=ct(It(t,20)),h=ct(It(t,50)),m=ct(It(t,200)),f=rn(i.high,i.low,t,14),v=ct(f.adx),g=ct(f.plusDI),y=ct(f.minusDI),b=ct(ke(i.high,i.low,t,14)),w=[],x=(U,it,Mt)=>w.push({label:U,value:it,signal:Mt}),C=U=>U==null||e==null?"neutral":e>U?"buy":"sell";x("RSI (14)",n==null?"\u2014":n.toFixed(2),n==null?"neutral":n<30?"buy":n>70?"sell":"neutral"),x("Stochastic %K",c==null?"\u2014":c.toFixed(2),c==null?"neutral":c<20?"buy":c>80?"sell":"neutral"),x("MACD",a==null?"\u2014":a.toFixed(3),a==null||r==null?"neutral":a>r?"buy":"sell"),x("EMA (20)",u==null?"\u2014":_(u),C(u)),x("SMA (20)",d==null?"\u2014":_(d),C(d)),x("SMA (50)",h==null?"\u2014":_(h),C(h)),x("SMA (200)",m==null?"\u2014":_(m),C(m)),x("ADX (14)",v==null?"\u2014":v.toFixed(2),v==null||g==null||y==null?"neutral":v>=25?g>y?"buy":"sell":"neutral");let M=w.filter(U=>U.signal==="buy").length,k=w.filter(U=>U.signal==="sell").length,S=w.length-M-k,N=M-k,R="Neutral",I="neutral";N>=4?(R="Strong buy",I="buy"):N>=2?(R="Buy",I="buy"):N<=-4?(R="Strong sell",I="sell"):N<=-2&&(R="Sell",I="sell");let L=-1/0,A=1/0,D=0;for(let U=0;U<s.candles.length;U++)L=Math.max(L,s.candles[U][2]),A=Math.min(A,s.candles[U][3]),D+=s.candles[U][5]||0;let $=s.candles[0][4],O=$?(e-$)/$*100:0;return{rows:w,buys:M,sells:k,neutrals:S,score:N,label:R,bias:I,stats:{"Period change":`${O>=0?"+":""}${O.toFixed(2)}%`,"Period high":_(L),"Period low":_(A),"Average volume":$e(D/Math.max(1,s.candles.length)),"ATR (14)":b==null?"\u2014":`${_(b)} (${(b/e*100).toFixed(2)}%)`,Bars:String(s.candles.length),Timezone:s.settings.timezone||s.dataMeta?.timezone||"\u2014",Interval:`${st()} \xB7 ${be()}`}}}function Wt(){let i=Ls();s.lastSummary=i;let t=p("summary-rows"),e=p("stats-grid"),n=document.querySelector(".gauge");if(!i){p("summary-score").textContent="\u2014",p("summary-signal").textContent="Waiting for data\u2026",p("summary-detail").textContent="Load a symbol to run the analysis.",n.className="gauge",t.innerHTML="",e.innerHTML="";return}p("summary-score").textContent=i.score>0?`+${i.score}`:String(i.score),p("summary-signal").textContent=i.label,p("summary-detail").textContent=`${i.buys} buy \xB7 ${i.sells} sell \xB7 ${i.neutrals} neutral`,n.className=`gauge ${i.bias}`,t.innerHTML=i.rows.map(o=>`<div class="summary-row">
        <span>${ft(o.label)}</span>
        <span class="val">${ft(o.value)}</span>
        <span class="signal-chip ${o.signal}">${o.signal}</span>
      </div>`).join(""),e.innerHTML=Object.entries(i.stats).map(([o,a])=>`<div class="stat"><dt>${ft(o)}</dt><dd>${ft(a)}</dd></div>`).join("")}function Ft(){let i=p("data-body"),t=p("data-count");if(!i||!t)return;if(!s.candles.length){i.innerHTML="",t.textContent="0",p("data-note").textContent="No bars loaded.";return}let e=Sn.has(s.interval),n=s.candles.slice(-ko).reverse(),o=n.map(([a,r,l,c,u,d])=>{let h=E.formatCached(e?"full":"dayYear",a);return`<tr>
        <td>${ft(h)}</td>
        <td>${_(r)}</td>
        <td>${_(l)}</td>
        <td>${_(c)}</td>
        <td class="${u>=r?"up-text":"down-text"}">${_(u)}</td>
        <td>${$e(d)}</td>
      </tr>`}).join("");i.innerHTML=o,t.textContent=String(s.candles.length),p("data-note").textContent=`Latest ${n.length} of ${s.candles.length} bars \xB7 ${s.dataMeta?.timezone||""}`}function Es(){if(!s.candles.length)return;let i=["time_utc,open,high,low,close,volume"];for(let[t,e,n,o,a,r]of s.candles)i.push(`${new Date(t).toISOString()},${e},${n},${o},${a},${r}`);To(i.join(`
`),`${s.symbol}-${s.interval}.csv`,"text/csv;charset=utf-8")}var ce=null;function ie(){let i=p("watchlist-list");if(i.innerHTML="",!s.watchlist.length){let t=document.createElement("li");t.className="empty",t.textContent="Add symbols to follow their quotes.",i.appendChild(t);return}for(let t of s.watchlist){let e=s.quotes.get(t),n=document.createElement("li");n.className="list-item watchlist-row",n.title=`Load ${t}`,n.draggable=!0,n.addEventListener("dragstart",h=>{ce=t,n.classList.add("dragging"),h.dataTransfer?.setData("text/plain",t),h.dataTransfer&&(h.dataTransfer.effectAllowed="move")}),n.addEventListener("dragend",()=>{ce=null,n.classList.remove("dragging");for(let h of i.querySelectorAll(".drop-before, .drop-after"))h.classList.remove("drop-before","drop-after")}),n.addEventListener("dragover",h=>{if(!ce||ce===t)return;h.preventDefault(),h.dataTransfer&&(h.dataTransfer.dropEffect="move");let m=n.getBoundingClientRect(),f=h.clientY>m.top+m.height/2;n.classList.toggle("drop-after",f),n.classList.toggle("drop-before",!f)}),n.addEventListener("dragleave",()=>n.classList.remove("drop-before","drop-after")),n.addEventListener("drop",h=>{h.preventDefault(),n.classList.remove("drop-before","drop-after");let m=ce;if(!m||m===t)return;let f=n.getBoundingClientRect(),v=h.clientY>f.top+f.height/2,g=s.watchlist.filter(b=>b!==m),y=g.indexOf(t);g.splice(v?y+1:y,0,m),s.watchlist=g,bn(),ie()});let o=document.createElement("div");o.className="list-main";let a=document.createElement("div");a.className="watch-head";let r=document.createElement("span");r.className="watch-symbol",r.textContent=t,a.appendChild(r);let l=document.createElement("span");l.className="list-meta",l.textContent=t===s.symbol?"On chart":"",o.append(a,l);let c=document.createElement("span");c.className="watch-price",c.textContent=e?Ao(e.price):"\u2014";let u=document.createElement("span");u.className=`watch-change ${e?e.change>=0?"up":"down":""}`,u.textContent=e?`${e.change>=0?"+":""}${e.changePct.toFixed(2)}%`:"";let d=document.createElement("button");d.type="button",d.className="icon-btn tiny",d.title="Remove from watchlist",d.textContent="\xD7",d.addEventListener("click",h=>{h.stopPropagation(),s.watchlist=s.watchlist.filter(m=>m!==t),bn(),ie()}),e||(o.title="Quote pending"),n.append(o,c,u,d),n.addEventListener("click",()=>{Ye(Hn(t)||{symbol:t,name:t})}),i.appendChild(n)}}async function je(){let i=s.watchlist.slice(0,15);if(i.length)try{let t=await zt(`/api/quotes?symbols=${encodeURIComponent(i.join(","))}`);for(let e of t.results||[])s.quotes.set(e.symbol,e);ie()}catch{}}function As(){let i=p("watchlist-input"),t=i.value.trim().toUpperCase();Gt.test(t)&&(s.watchlist.includes(t)||(s.watchlist.push(t),bn()),i.value="",ie(),je())}function Mi(){return{chartType:s.settings.chartType,logScale:s.settings.logScale,showGrid:s.settings.showGrid,background:s.settings.background,gridColor:s.settings.gridColor,upColor:s.settings.upColor,downColor:s.settings.downColor,upBorderColor:s.settings.upBorderColor,downBorderColor:s.settings.downBorderColor,upWickColor:s.settings.upWickColor,downWickColor:s.settings.downWickColor,borderVisible:s.settings.borderVisible,wickVisible:s.settings.wickVisible,lineColor:s.settings.lineColor}}function ki(){p("set-chart-type").value=s.settings.chartType,p("set-background").value=s.settings.background,p("set-grid-color").value=s.settings.gridColor,p("set-up-color").value=s.settings.upColor,p("set-down-color").value=s.settings.downColor,p("set-up-border-color").value=s.settings.upBorderColor,p("set-down-border-color").value=s.settings.downBorderColor,p("set-up-wick-color").value=s.settings.upWickColor,p("set-down-wick-color").value=s.settings.downWickColor,p("set-border-visible").checked=s.settings.borderVisible,p("set-wick-visible").checked=s.settings.wickVisible,p("set-line-color").value=s.settings.lineColor,p("set-grid").checked=s.settings.showGrid,p("set-log").checked=s.settings.logScale,p("set-live").checked=s.settings.live,p("set-chart-shift").value=String(s.settings.chartShift),p("live-toggle").classList.toggle("on",s.settings.live)}function tt(i,t){s.settings[i]=t,E.setOptions(Mi()),i==="chartShift"&&E.setChartShift(t),i==="live"&&(s.settings.liveOff=!t,we()),i==="timezone"&&(E.setTimezone(t||null),yn(),Ft(),xt()),ki(),Ke(),et()}var Ds=[["","Exchange time"],["UTC","UTC"],["Africa/Nairobi","Nairobi"],["Africa/Lagos","Lagos"],["Africa/Johannesburg","Johannesburg"],["Europe/London","London"],["Europe/Paris","Paris"],["Europe/Berlin","Berlin"],["Europe/Zurich","Zurich"],["Europe/Istanbul","Istanbul"],["Europe/Moscow","Moscow"],["America/New_York","New York"],["America/Chicago","Chicago"],["America/Los_Angeles","Los Angeles"],["America/Toronto","Toronto"],["America/Sao_Paulo","Sao Paulo"],["Asia/Dubai","Dubai"],["Asia/Karachi","Karachi"],["Asia/Kolkata","Mumbai"],["Asia/Dhaka","Dhaka"],["Asia/Bangkok","Bangkok"],["Asia/Jakarta","Jakarta"],["Asia/Singapore","Singapore"],["Asia/Hong_Kong","Hong Kong"],["Asia/Shanghai","Shanghai"],["Asia/Tokyo","Tokyo"],["Asia/Seoul","Seoul"],["Australia/Sydney","Sydney"],["Pacific/Auckland","Auckland"]];function Ts(i){try{return new Intl.DateTimeFormat("en-GB",{timeZone:i||"UTC",hour:"2-digit",minute:"2-digit",hour12:!1}).format(new Date)}catch{return"\u2014"}}function Ns(){let i=p("tz-btn"),t=p("tz-menu");if(!i||!t)return;let e=()=>{let n=s.settings.timezone||"";t.innerHTML="";for(let[o,a]of Ds){let r=document.createElement("button");r.type="button",r.className=`menu-item${o===n?" active":""}`;let l=document.createElement("span");l.textContent=a;let c=document.createElement("span");c.className="tz-time",c.textContent=Ts(o||s.dataMeta?.timezone||"UTC"),r.append(l,c),r.addEventListener("click",()=>{tt("timezone",o),t.hidden=!0}),t.appendChild(r)}};i.addEventListener("click",n=>{n.stopPropagation(),t.hidden&&e(),t.hidden=!t.hidden}),document.addEventListener("click",n=>{if(t.hidden)return;let o=n.target;o instanceof Node&&(t.contains(o)||i.contains(o))||(t.hidden=!0)}),document.addEventListener("keydown",n=>{n.key==="Escape"&&(t.hidden=!0)})}function Is(i){if(!Array.isArray(i)||!i.length)return!1;let t=s.candles,e=!1;for(let n of i){if(!Array.isArray(n)||n.length<5)continue;let o=t.length-1;if(o>=0&&n[0]===t[o][0])t[o]=n,e=!0;else if(o<0||n[0]>t[o][0])t.push(n),e=!0;else for(let a=Math.max(0,o-24);a<=o;a++)if(t[a][0]===n[0]){t[a]=n,e=!0;break}}return e}function Li(){s.spotStream&&(s.spotStream.close(),s.spotStream=null)}function Ps(i){if(String(i.marketState||"").toLowerCase()==="closed"||i.stale)return"spot \xB7 market closed";let e=Number(i.ageMs);return!Number.isFinite(e)||e<1500?"spot \xB7 live":`spot \xB7 ${(e/1e3).toFixed(1)}s`}function Ei(i){mt(`${s.candles.length} bars \xB7 ${st()} \xB7 ${be()} \xB7 ${Ps(i)}`);let t=p("status");t.title=[i.feed,i.source,i.bid?`bid ${i.bid}`:"",i.ask?`ask ${i.ask}`:""].filter(Boolean).join(" \xB7 ")}function Ai(i,t){let e=s.candles[s.candles.length-1];if(!e)return;let n=Number(t);Number.isFinite(n)&&n<e[0]||(e[4]=i,e[2]=Math.max(e[2],i),e[3]=Math.min(e[3],i))}function Rs(i,t){let e=s.interval==="15s"?15e3:3e4,n=Math.floor((Number(t)||Date.now())/e)*e,o=s.candles[s.candles.length-1];if(!o||n>o[0]){let a=[n,i,i,i,i,0];s.candles.push(a),s.liveBarTime=n,E.count?E.updateLive([a],i):(E.setData(s.candles,{symbol:s.symbol,intervalLabel:st(),name:s.name,candles:s.candles}),Qt(),at()),mt(`${s.candles.length} bars \xB7 ${st()} \xB7 built from live ticks`);return}o[4]=i,o[2]=Math.max(o[2],i),o[3]=Math.min(o[3],i),E.updateLive([o],i)}function Fs(i){if(!i||s.replay||String(i.symbol).toUpperCase()!==s.symbol)return;let t=Number(i.price);if(!Number.isFinite(t))return;s.spot=i,s.livePrice=t,Xe.has(s.interval)?Rs(t,i.timestamp):Ai(t,i.timestamp);let e=Number(i.previousClose);if(Number.isFinite(e)){let n=e!==s.livePrevClose;s.livePrevClose=e,n&&xt()}E.updateSpot(t,Number(i.timestamp)||null),Ut(),Ei(i),hi()}function zs(){if(Li(),!s.settings.live||s.replay||typeof EventSource>"u")return;let i=s.symbol,t=new EventSource(`/api/stream?symbol=${encodeURIComponent(i)}`);s.spotStream=t,t.onmessage=e=>{if(s.spotStream===t)try{Fs(JSON.parse(e.data))}catch{}},t.addEventListener("unsupported",()=>{t.close(),s.spotStream===t&&(s.spotStream=null)})}function $s(i){if(!i||String(i.symbol).toUpperCase()!==s.symbol)return;let t=i.liveInterval===s.interval?i.bars||[]:[],e=Is(t),n=Number(i.price),o=s.spot&&i.spot&&Number(s.spot.timestamp)>Number(i.spot.timestamp);if(E.updateLive(t,Number.isFinite(n)&&!o?n:null),Number.isFinite(n)&&!o){s.livePrice=n,i.spot&&(s.spot=i.spot);let r=Number(i.previousClose)||null,l=r!==s.livePrevClose;s.livePrevClose=r,Ut(),l&&xt()}s.spot&&Number.isFinite(s.livePrice)&&(Xe.has(s.interval)||Ai(s.livePrice,s.spot.timestamp),E.updateSpot(s.livePrice,Number(s.spot.timestamp)||null));let a=s.candles.length?s.candles[s.candles.length-1][0]:null;if(e&&a!==s.liveBarTime&&(s.liveBarTime=a,at(),Ft()),i.spot)Ei(i.spot);else{let r=Number(i.ageMs)||0;mt(`${s.candles.length} bars \xB7 ${st()} \xB7 ${be()} \xB7 live ${r<1500?"now":`${(r/1e3).toFixed(1)}s`}`)}}async function ii(){if(s.liveInFlight||s.replay||!s.settings.live)return;s.liveInFlight=!0;let i=s.symbol;try{let t=await zt(`/api/live?symbol=${encodeURIComponent(i)}&interval=${encodeURIComponent(s.interval)}`);s.symbol===i&&$s(t),Date.now()-s.lastRefreshAt>6e4&&(s.lastRefreshAt=Date.now(),Ht({silent:!0,preserveView:!0}))}catch{}finally{s.liveInFlight=!1}}function we(){if(s.liveTimer&&(clearInterval(s.liveTimer),s.liveTimer=null),p("live-toggle").classList.toggle("on",s.settings.live),p("set-live").checked=s.settings.live,!s.settings.live){Li(),s.spot=null;return}zs(),s.lastRefreshAt=Date.now();let i=Sn.has(s.interval)?250:1500;s.liveTimer=setInterval(()=>{document.hidden||s.replay||ii()},i),ii()}function Bs(){for(let i of document.querySelectorAll("#draw-tools .tool[data-tool]"))i.addEventListener("click",()=>E.setTool(i.dataset.tool));p("clear-drawings").addEventListener("click",()=>E.clearDrawings()),p("settings-clear-drawings").addEventListener("click",()=>E.clearDrawings())}function Os(i){for(let t of document.querySelectorAll("#draw-tools .tool[data-tool]"))t.classList.toggle("active",t.dataset.tool===i)}function Pe(i){document.body.classList.add("panel-open"),i&&ve(i)}function Fe(i){let t=li(i);return s.settings.panelWidth=t,document.documentElement.style.setProperty("--panel-width",`${t}px`),t}function Us(){window.matchMedia("(max-width: 720px)").matches&&document.body.classList.remove("panel-open"),p("toggle-panel").addEventListener("click",()=>{document.body.classList.toggle("panel-open")});let i=p("panel-resizer");if(i){let e=null;i.addEventListener("pointerdown",o=>{o.pointerType==="mouse"&&o.button!==0||(e={startX:o.clientX,startWidth:s.settings.panelWidth||360},i.classList.add("dragging"),i.setPointerCapture?.(o.pointerId),o.preventDefault())}),i.addEventListener("pointermove",o=>{e&&Fe(e.startWidth-(o.clientX-e.startX))});let n=o=>{if(e){e=null,i.classList.remove("dragging");try{i.releasePointerCapture?.(o.pointerId)}catch{}et()}};i.addEventListener("pointerup",n),i.addEventListener("pointercancel",n),i.addEventListener("dblclick",()=>{Fe(360),et()}),window.addEventListener("resize",()=>Fe(s.settings.panelWidth))}p("close-panel").addEventListener("click",()=>{document.body.classList.remove("panel-open")}),p("open-search").addEventListener("click",We),p("quick-search").addEventListener("click",We),p("open-indicators").addEventListener("click",()=>Pe("indicators")),p("open-settings").addEventListener("click",()=>Pe("settings")),p("open-alert").addEventListener("click",Qn),p("new-alert").addEventListener("click",Qn),p("close-alert").addEventListener("click",Be),p("create-alert").addEventListener("click",_o),p("alert-modal").addEventListener("mousedown",e=>{e.target===p("alert-modal")&&Be()}),p("close-indicator-modal").addEventListener("click",ue),p("indicator-modal-done").addEventListener("click",ue),p("indicator-modal-remove").addEventListener("click",()=>{let e=ee;ue(),e&&An(e)}),p("indicator-modal-visible").addEventListener("change",e=>{let n=s.active.find(o=>o.id===ee);n&&(n.hidden=!e.target.checked,et(),at())}),p("indicator-modal").addEventListener("mousedown",e=>{e.target===p("indicator-modal")&&ue()}),p("close-drawing-modal").addEventListener("click",Ie),p("drawing-modal-done").addEventListener("click",Ie),p("drawing-modal-duplicate").addEventListener("click",()=>{if(!Et)return;let e=E.duplicateDrawing(Et);wt(),e&&Ue(e)}),p("drawing-modal-lock").addEventListener("change",e=>{Et&&(E.setDrawingLocked(Et,e.target.checked),wt())}),p("drawing-modal-remove").addEventListener("click",()=>{let e=Et;Ie(),e&&(E.removeDrawing(e),wt())}),p("drawing-modal").addEventListener("mousedown",e=>{e.target===p("drawing-modal")&&Ie()}),p("interval-btn").addEventListener("click",e=>{e.stopPropagation(),p("charttype-menu").hidden=!0,p("interval-menu").hidden=!p("interval-menu").hidden}),p("charttype-btn").addEventListener("click",e=>{e.stopPropagation(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!p("charttype-menu").hidden});for(let e of document.querySelectorAll("#charttype-menu [data-charttype]"))e.addEventListener("click",()=>{tt("chartType",e.dataset.charttype),p("charttype-menu").hidden=!0,Ke()});document.addEventListener("click",e=>{e.target.closest(".tv-menu-wrap")||(p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0)}),p("undo-btn").addEventListener("click",fi),p("redo-btn").addEventListener("click",vn),p("replay-btn").addEventListener("click",()=>{s.replay?te(!0):qo(),p("replay-btn").classList.toggle("active",!!s.replay)}),p("replay-play").addEventListener("click",Zo),p("replay-step").addEventListener("click",Go),p("replay-exit").addEventListener("click",()=>te(!0)),p("fullscreen").addEventListener("click",async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}}),p("zoom-in").addEventListener("click",()=>E.zoomBy(.75)),p("zoom-out").addEventListener("click",()=>E.zoomBy(1.33)),p("scroll-left").addEventListener("click",()=>E.scrollBy(-1)),p("scroll-right").addEventListener("click",()=>E.scrollBy(1)),p("detail-technicals").addEventListener("click",e=>{e.target.closest("[data-tech-tab]")&&Pe(e.target.closest("[data-tech-tab]").dataset.techTab)}),p("new-indicator").addEventListener("click",()=>{Pe("indicators"),Ci(null)}),p("close-editor").addEventListener("click",Si),p("run-indicator").addEventListener("click",()=>xn(!1)),p("save-indicator").addEventListener("click",()=>xn(!0)),p("refresh").addEventListener("click",()=>Ht()),p("live-toggle").addEventListener("click",()=>tt("live",!s.settings.live));let t=p("export-csv");t&&t.addEventListener("click",Es);for(let e of document.querySelectorAll(".tab"))e.addEventListener("click",()=>ve(e.dataset.tab));for(let e of document.querySelectorAll(".snippet"))e.addEventListener("click",()=>{let n=fs[e.dataset.snippet];n&&ps(n)});p("snapshot").addEventListener("click",()=>{try{let e=E.snapshot(),n=document.createElement("a");n.href=e,n.download=`${s.symbol}-${s.interval}.png`,document.body.appendChild(n),n.click(),n.remove()}catch{At("Could not export the chart image.",!0)}}),p("watchlist-form").addEventListener("submit",e=>{e.preventDefault(),As()}),p("set-chart-type").addEventListener("change",e=>tt("chartType",e.target.value)),p("set-background").addEventListener("input",e=>tt("background",e.target.value)),p("set-grid-color").addEventListener("input",e=>tt("gridColor",e.target.value)),p("set-up-color").addEventListener("input",e=>tt("upColor",e.target.value)),p("set-down-color").addEventListener("input",e=>tt("downColor",e.target.value)),p("set-up-border-color").addEventListener("input",e=>tt("upBorderColor",e.target.value)),p("set-down-border-color").addEventListener("input",e=>tt("downBorderColor",e.target.value)),p("set-up-wick-color").addEventListener("input",e=>tt("upWickColor",e.target.value)),p("set-down-wick-color").addEventListener("input",e=>tt("downWickColor",e.target.value)),p("set-border-visible").addEventListener("change",e=>tt("borderVisible",e.target.checked)),p("set-wick-visible").addEventListener("change",e=>tt("wickVisible",e.target.checked)),p("set-line-color").addEventListener("input",e=>tt("lineColor",e.target.value)),p("set-grid").addEventListener("change",e=>tt("showGrid",e.target.checked)),p("set-log").addEventListener("change",e=>tt("logScale",e.target.checked)),p("set-live").addEventListener("change",e=>tt("live",e.target.checked)),p("set-chart-shift").addEventListener("change",e=>tt("chartShift",Mn(e.target.value))),p("reset-view").addEventListener("click",()=>E.resetView()),p("settings-reset-scale").addEventListener("click",()=>E.resetPriceScale())}function Ws(){let i=p("indicator-code");i.addEventListener("input",fe),i.addEventListener("scroll",xi),i.addEventListener("keydown",t=>{if(t.key==="Tab"){t.preventDefault();let e=i.selectionStart,n=i.selectionEnd;i.value=`${i.value.slice(0,e)}  ${i.value.slice(n)}`,i.selectionStart=i.selectionEnd=e+2,fe()}(t.metaKey||t.ctrlKey)&&t.key==="Enter"&&(t.preventDefault(),xn(!1))})}function Hs(){document.addEventListener("keydown",i=>{let t=document.activeElement?.tagName,e=t==="INPUT"||t==="TEXTAREA"||t==="SELECT",n=i.metaKey||i.ctrlKey;if(n&&i.key.toLowerCase()==="k"){i.preventDefault(),We();return}i.key==="/"&&!e&&(i.preventDefault(),We()),n&&i.key.toLowerCase()==="z"&&!e&&(i.preventDefault(),i.shiftKey?vn():fi()),n&&i.key.toLowerCase()==="y"&&!e&&(i.preventDefault(),vn()),i.key==="Escape"&&(E.cancelAction(),He(),Be(),p("interval-menu").hidden=!0,p("charttype-menu").hidden=!0),(i.key==="Delete"||i.key==="Backspace")&&!e&&E.selectedId&&(i.preventDefault(),E.deleteSelected())})}function Vs(){E.onRenderStats=t=>{s.renderStats=t,ui()},E.onChartShiftChange=t=>{s.settings.chartShift=Mn(t);let e=p("set-chart-shift");e&&(e.value=String(s.settings.chartShift)),St()},E.onDrawingsChange=t=>{let e=Array.isArray(t)?t:[],n=e.filter(de),o=e.filter(h=>h&&!de(h)),a=kn(),r=Jt(),l=fn(a),c=fn(r),u=JSON.stringify(l)!==JSON.stringify(n),d=JSON.stringify(c)!==JSON.stringify(o);if(!s.applyingHistory&&(u||d)){let h=u?{key:a,list:l}:{key:r,list:c};s.undoStack.push(h),s.undoStack.length>40&&s.undoStack.shift(),s.redoStack=[]}n.length?s.drawings[a]=n:delete s.drawings[a];for(let h of Object.keys(s.drawings)){if(h===a||h.split("|")[0]!==s.symbol)continue;let m=s.drawings[h];if(!Array.isArray(m))continue;let f=m.filter(v=>!de(v));f.length?s.drawings[h]=f:delete s.drawings[h]}o.length?s.drawings[r]=o:delete s.drawings[r],Ln(),wt(),En()},E.onToolChange=t=>Os(t),E.onViewChange=()=>Uo(),E.onLegendClick=t=>wn(t),E.onDrawingClick=t=>Ue(t);let i=()=>{E.count&&(s.views[Jt()]=E.getViewState()),St()};window.addEventListener("beforeunload",i),document.addEventListener("visibilitychange",()=>{document.hidden&&i()})}async function Ys(){globalThis.__pyview={chart:E,state:s,listBuiltins:()=>Rt.map(t=>({id:t.id,name:t.name,pane:t.pane})),visible:()=>E.visible(),legendHits:()=>E.legendHits.map(t=>({...t})),runBuiltin:t=>{let e=Rt.find(n=>n.id===t);return e?re(e,ge(s.candles),{},{meta:s.dataMeta,precision:E.precision}):{ok:!1,error:"unknown indicator: "+t}}},Yn(),Vs(),vs(),Ns(),Us(),Ws(),Hs(),Bs(),js();try{s.meta=await zt("/api/meta")}catch{s.meta=Mo(),s.metaOffline=!0,At(ai,!0),mt("Offline \xB7 retrying")}await Wo();let i=new Set((s.meta?.instruments||[]).map(t=>t.symbol));if(i.size&&!i.has(s.symbol)){let t=(s.meta.instruments||[]).find(e=>e.symbol===ze)||s.meta.instruments[0];t&&(s.symbol=t.symbol,s.name=t.name||t.symbol,s.instrument={symbol:t.symbol,name:t.name||t.symbol,exchange:t.exchange||"",type:t.category||t.type||""})}if(Fe(s.settings.panelWidth),!s.active.length)for(let t of[Ot,"builtin:sessions","builtin:liquidity"]){let e=Rt.find(n=>n.id===t);e&&s.active.push({id:e.id,sourceId:e.id,name:e.name,pane:e.pane,code:e.code,allowEmpty:e.allowEmpty,inputs:{},hidden:!1})}E.setOptions(Mi()),E.setChartShift(s.settings.chartShift),E.setTimezone(s.settings.timezone||null),p("symbol-input").value=s.symbol,Ze(),Ge(),Je(),ne(),pe(),wt(),ie(),ye(),Wt(),Ft(),xt(),ki(),Ke(),En(),we(),yn(),s.clockTimer=setInterval(yn,1e3),ve(s.tab),s.quoteTimer=setInterval(()=>{document.hidden||je()},5e3),await Ht(),je(),s.metaOffline&&Di()}async function Di(i=0){clearTimeout(s.metaRetry);try{let t=await zt("/api/meta");if(!t||!Array.isArray(t.intervals)||!t.intervals.length)throw new Error("Invalid server metadata");if(s.meta=t,s.metaOffline=!1,!t.intervals.some(n=>n.id===s.interval)){let n=t.intervals.find(o=>o.id===t.defaultInterval);s.interval=n?n.id:t.intervals[0].id}let e=t.intervals.find(n=>n.id===s.interval);e&&!e.ranges.some(n=>n.id===s.range)&&(s.range=mi(e)),Ge(),Je(),p("chart-message").textContent===ai&&Qt(),mt("Connected"),s.candles.length||Ht();return}catch{s.metaOffline=!0}i<20&&(s.metaRetry=setTimeout(()=>Di(i+1),Math.min(3e4,2e3+i*1e3)))}function js(){p("indicator-code").value=ln,fe(),p("indicator-name").value="My indicator"}Ys();
//# sourceMappingURL=app.js.map
