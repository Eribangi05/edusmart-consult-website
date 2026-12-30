/* ============================================================================
   Tiny self-contained QR code generator (byte mode, no external libraries).
   Based on the public-domain QR algorithm (Reed-Solomon over GF(256), the eight
   standard data masks with penalty scoring). Fully offline. Used for the parent
   progress card so a family phone camera can open a read-only summary.
   API:  QR.svg(text, {ecl:'M', scale:6, margin:4}) -> SVG string
   ============================================================================ */
(function(){
  // ---- Galois field GF(256) tables (generator 0x11D) ----
  const EXP=new Array(512), LOG=new Array(256);
  (function(){ let x=1; for(let i=0;i<255;i++){ EXP[i]=x; LOG[x]=i; x<<=1; if(x&0x100) x^=0x11D; } for(let i=255;i<512;i++) EXP[i]=EXP[i-255]; })();
  function gmul(a,b){ return (a===0||b===0)?0:EXP[LOG[a]+LOG[b]]; }
  // Reed-Solomon generator polynomial of given degree
  function rsGen(deg){ let p=[1]; for(let i=0;i<deg;i++){ const np=new Array(p.length+1).fill(0);
    for(let j=0;j<p.length;j++){ np[j]^=gmul(p[j],1); np[j+1]^=gmul(p[j],EXP[i]); } p=np; } return p; }
  function rsEncode(data, ecLen){ const gen=rsGen(ecLen); const res=new Array(ecLen).fill(0);
    for(let i=0;i<data.length;i++){ const factor=data[i]^res[0]; res.shift(); res.push(0);
      // gen[0] is the leading 1 (handled by the shift); fold gen[1..ecLen] into res
      if(factor!==0) for(let j=0;j<ecLen;j++) res[j]^=gmul(gen[j+1],factor); } return res; }

  // ---- capacity + EC parameters (byte mode). Table: version -> ECL -> [ecPerBlock, blocksG1, dataG1, blocksG2, dataG2] ----
  const ECL={L:0,M:1,Q:2,H:3};
  // total data codewords per (version, ecl) and error blocks. Support versions 1..10 (enough for a short URL/text).
  const BLOCKS={ // [ecCodewordsPerBlock, numBlocksGroup1, dataCwGroup1, numBlocksGroup2, dataCwGroup2]
    1:{L:[7,1,19,0,0],M:[10,1,16,0,0],Q:[13,1,13,0,0],H:[17,1,9,0,0]},
    2:{L:[10,1,34,0,0],M:[16,1,28,0,0],Q:[22,1,22,0,0],H:[28,1,16,0,0]},
    3:{L:[15,1,55,0,0],M:[26,1,44,0,0],Q:[18,2,17,0,0],H:[22,2,13,0,0]},
    4:{L:[20,1,80,0,0],M:[18,2,32,0,0],Q:[26,2,24,0,0],H:[16,4,9,0,0]},
    5:{L:[26,1,108,0,0],M:[24,2,43,0,0],Q:[18,2,15,2,16],H:[22,2,11,2,12]},
    6:{L:[18,2,68,0,0],M:[16,4,27,0,0],Q:[24,4,19,0,0],H:[28,4,15,0,0]},
    7:{L:[20,2,78,0,0],M:[18,4,31,0,0],Q:[18,2,14,4,15],H:[26,4,13,1,14]},
    8:{L:[24,2,97,0,0],M:[22,2,38,2,39],Q:[22,4,18,2,19],H:[26,4,14,2,15]},
    9:{L:[30,2,116,0,0],M:[22,3,36,2,37],Q:[20,4,16,4,17],H:[24,4,12,4,13]},
    10:{L:[18,2,68,2,69],M:[26,4,43,1,44],Q:[24,6,19,2,20],H:[28,6,15,2,16]}
  };
  function dataCapacity(v,ecl){ const b=BLOCKS[v][ecl]; return b[1]*b[2]+b[3]*b[4]; }
  // char-count indicator bits for byte mode: 8 (v1-9), 16 (v10+)
  function ccBits(v){ return v<10?8:16; }

  // ---- bit buffer ----
  function BitBuf(){ this.bits=[]; }
  BitBuf.prototype.put=function(val,len){ for(let i=len-1;i>=0;i--) this.bits.push((val>>>i)&1); };

  function chooseVersion(len, ecl){
    for(let v=1;v<=6;v++){ const cap=dataCapacity(v,ecl); const need=Math.ceil((4+ccBits(v)+len*8)/8); if(need<=cap) return v; }
    return null; // too long (versions capped at 6; keep payloads short)
  }

  // ---- module placement helpers ----
  function alignPositions(v){ // alignment pattern centres
    const T={1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50]};
    return T[v]||[];
  }
  const ECL2FMT={L:1,M:0,Q:3,H:2};
  function fmtBits(ecl,mask){
    const data=((ECL2FMT[ecl]&3)<<3)|(mask&7);   // 5-bit format data
    let rem=data<<10;
    for(let i=14;i>=10;i--){ if(rem&(1<<i)) rem^=(0x537<<(i-10)); }
    return (((data<<10)|rem)^0x5412)&0x7FFF;      // 15-bit BCH, XOR-masked
  }

  function buildMatrix(v, dataBits, ecl){
    const size=17+v*4;
    const m=[], reserved=[];
    for(let r=0;r<size;r++){ m.push(new Array(size).fill(0)); reserved.push(new Array(size).fill(false)); }
    function setF(r,c,val){ m[r][c]=val?1:0; reserved[r][c]=true; }
    // finder patterns + separators
    function finder(r,c){ for(let dr=-1;dr<=7;dr++) for(let dc=-1;dc<=7;dc++){ const rr=r+dr,cc=c+dc; if(rr<0||cc<0||rr>=size||cc>=size) continue;
      const inRing=(dr>=0&&dr<=6&&dc>=0&&dc<=6); const on=inRing&&((dr===0||dr===6||dc===0||dc===6)||(dr>=2&&dr<=4&&dc>=2&&dc<=4)); setF(rr,cc,on); } }
    finder(0,0); finder(0,size-7); finder(size-7,0);
    // timing patterns
    for(let i=8;i<size-8;i++){ if(!reserved[6][i]) setF(6,i,i%2===0); if(!reserved[i][6]) setF(i,6,i%2===0); }
    // alignment patterns
    const ap=alignPositions(v);
    ap.forEach(r=>ap.forEach(c=>{ if(reserved[r][c]) return; for(let dr=-2;dr<=2;dr++) for(let dc=-2;dc<=2;dc++){ const on=(Math.max(Math.abs(dr),Math.abs(dc))!==1); setF(r+dr,c+dc,on); } }));
    // dark module + reserve format areas
    setF(size-8,8,true);
    for(let i=0;i<9;i++){ if(!reserved[8][i]){reserved[8][i]=true;} if(!reserved[i][8]){reserved[i][8]=true;} }
    for(let i=0;i<8;i++){ reserved[8][size-1-i]=true; reserved[size-1-i][8]=true; }
    // place data bits zigzag
    let bi=0, up=true;
    for(let col=size-1;col>0;col-=2){ if(col===6) col--; // skip timing column
      for(let k=0;k<size;k++){ const row=up?size-1-k:k;
        for(let c=0;c<2;c++){ const cc=col-c; if(reserved[row][cc]) continue; let bit=bi<dataBits.length?dataBits[bi]:0; bi++; m[row][cc]=bit; }
      } up=!up;
    }
    // masks
    function maskFn(i,r,c){ switch(i){ case 0:return (r+c)%2===0; case 1:return r%2===0; case 2:return c%3===0; case 3:return (r+c)%3===0;
      case 4:return (Math.floor(r/2)+Math.floor(c/3))%2===0; case 5:return (r*c)%2+(r*c)%3===0; case 6:return ((r*c)%2+(r*c)%3)%2===0; case 7:return ((r+c)%2+(r*c)%3)%2===0; } }
    function applyMask(mat,i){ const out=mat.map(row=>row.slice()); for(let r=0;r<size;r++) for(let c=0;c<size;c++){ if(!reserved[r][c] && maskFn(i,r,c)) out[r][c]^=1; } return out; }
    function placeFormat(mat,ecl,mask){ const bits=fmtBits(ecl,mask);
      // bit i (LSB first); canonical ISO 18004 placement (matches every decoder)
      for(let i=0;i<15;i++){ const b=(bits>>>i)&1;
        // vertical run down column 8
        if(i<6) mat[i][8]=b;
        else if(i<8) mat[i+1][8]=b;
        else mat[size-15+i][8]=b;
        // horizontal run across row 8
        if(i<8) mat[8][size-i-1]=b;
        else if(i<9) mat[8][7]=b;
        else mat[8][15-i-1]=b;
      }
      mat[size-8][8]=1;               // always-dark module
    }
    function penalty(mat){ let p=0;
      // rule1: runs
      for(let r=0;r<size;r++){ let run=1; for(let c=1;c<size;c++){ if(mat[r][c]===mat[r][c-1]) run++; else { if(run>=5)p+=3+(run-5); run=1; } } if(run>=5)p+=3+(run-5); }
      for(let c=0;c<size;c++){ let run=1; for(let r=1;r<size;r++){ if(mat[r][c]===mat[r-1][c]) run++; else { if(run>=5)p+=3+(run-5); run=1; } } if(run>=5)p+=3+(run-5); }
      // rule2: 2x2 blocks
      for(let r=0;r<size-1;r++) for(let c=0;c<size-1;c++){ const v0=mat[r][c]; if(v0===mat[r][c+1]&&v0===mat[r+1][c]&&v0===mat[r+1][c+1]) p+=3; }
      // rule3: finder-like patterns
      const pat=[1,0,1,1,1,0,1];
      function match(r,c,dr,dc){ for(let i=0;i<7;i++){ const rr=r+dr*i,cc=c+dc*i; if(rr<0||cc<0||rr>=size||cc>=size||mat[rr][cc]!==pat[i]) return false; } return true; }
      for(let r=0;r<size;r++) for(let c=0;c<size;c++){ if(match(r,c,0,1))p+=40; if(match(r,c,1,0))p+=40; }
      // rule4: dark ratio
      let dark=0; for(let r=0;r<size;r++) for(let c=0;c<size;c++) dark+=mat[r][c]; const ratio=dark/(size*size)*100;
      p+=Math.floor(Math.abs(ratio-50)/5)*10; return p; }
    let best=null,bestP=Infinity;
    for(let mi=0;mi<8;mi++){ const cand=applyMask(m,mi); placeFormat(cand,ecl,mi); const pp=penalty(cand); if(pp<bestP){ bestP=pp; best=cand; } }
    return best;
  }

  function encode(text, ecl){
    ecl=ecl||'M'; const bytes=[]; // UTF-8 encode
    for(const ch of unescape(encodeURIComponent(text))) bytes.push(ch.charCodeAt(0));
    const v=chooseVersion(bytes.length, ecl); if(!v) throw new Error('QR: content too long');
    const bb=new BitBuf(); bb.put(4,4); bb.put(bytes.length, ccBits(v)); bytes.forEach(b=>bb.put(b,8));
    const cap=dataCapacity(v,ecl)*8;
    for(let i=0;i<4 && bb.bits.length<cap;i++) bb.bits.push(0); // terminator
    while(bb.bits.length%8!==0) bb.bits.push(0);
    // pad bytes
    const padBytes=[0xEC,0x11]; let pi=0;
    while(bb.bits.length<cap){ const pad=padBytes[pi++%2]; bb.put(pad,8); }
    // to data codewords
    const dcw=[]; for(let i=0;i<bb.bits.length;i+=8){ let v2=0; for(let j=0;j<8;j++) v2=(v2<<1)|bb.bits[i+j]; dcw.push(v2); }
    // split into blocks, compute EC, interleave
    const [ecLen,g1b,g1d,g2b,g2d]=BLOCKS[v][ecl];
    const blocks=[]; let idx=0;
    for(let i=0;i<g1b;i++){ blocks.push(dcw.slice(idx,idx+g1d)); idx+=g1d; }
    for(let i=0;i<g2b;i++){ blocks.push(dcw.slice(idx,idx+g2d)); idx+=g2d; }
    const ecBlocks=blocks.map(b=>rsEncode(b,ecLen));
    const maxData=Math.max(g1d,g2d);
    const finalCw=[];
    for(let i=0;i<maxData;i++) blocks.forEach(b=>{ if(i<b.length) finalCw.push(b[i]); });
    for(let i=0;i<ecLen;i++) ecBlocks.forEach(b=>finalCw.push(b[i]));
    // to bits
    const dataBits=[]; finalCw.forEach(cw=>{ for(let i=7;i>=0;i--) dataBits.push((cw>>>i)&1); });
    const matrix=buildMatrix(v, dataBits, ecl);
    return matrix;
  }

  function svg(text, opts){
    opts=opts||{}; const scale=opts.scale||6, margin=opts.margin==null?4:opts.margin;
    const m=encode(text, opts.ecl||'M'); const size=m.length; const dim=(size+margin*2)*scale;
    let path='';
    for(let r=0;r<size;r++) for(let c=0;c<size;c++){ if(m[r][c]) path+=`M${(c+margin)*scale} ${(r+margin)*scale}h${scale}v${scale}h-${scale}z`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges">`+
      `<rect width="${dim}" height="${dim}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
  }

  window.QR={ svg, encode };
})();
