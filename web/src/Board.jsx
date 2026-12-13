import {useRef, useState} from 'react';

const names = {p:'пішак',r:'тура',n:'кінь',b:'слон',q:'ферзь',k:'король'};
const squares = Array.from({length:64}, (_,i) => 'abcdefgh'[i%8] + (8-Math.floor(i/8)));

export function Piece({id, className = 'piece', style}) {
  return <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true">
    <use href={'pieces.svg#' + id}/>
  </svg>;
}

function Guide({move, order}) {
  const point = square => {
    const index = order.indexOf(square);
    return [index%8, Math.floor(index/8)];
  };
  const [x,y] = point(move.from);
  const [tx,ty] = point(move.to);
  const angle = Math.atan2(ty-y,tx-x)*180/Math.PI;
  const len = Math.hypot(ty-y,tx-x)*100;
  return <svg id="guide" viewBox="0 0 800 800" aria-hidden="true">
    <g transform={`translate(${x*100+50} ${y*100+50}) rotate(${angle})`}>
      <path d={`M22 -10 H${len-41} V-29 L${len} 0 L${len-41} 29 V10 H22Z`} fill="#ffbd36" stroke="#885500" strokeWidth="2" opacity=".94"/>
    </g>
  </svg>;
}

export default function Board({game, previous, guide, prefs, flipped, playable, feedback, attempt, clearFeedback}) {
  const [selected,select] = useState(null);
  const [ghost,setGhost] = useState(null);
  const pointer = useRef(null);
  const order = flipped ? squares.slice().reverse() : squares;
  const legal = new Set(selected && prefs.dots ?
    game.moves({square:selected,verbose:true}).map(m => m.to) : []);
  const mine = s => game.get(s)?.color === game.turn();

  function click(square) {
    if (!playable) return;
    clearFeedback();
    if (selected && !mine(square)) {
      attempt(selected,square);
      select(null);
    } else {
      select(selected !== square && mine(square) ? square : null);
    }
  }

  function down(event) {
    const cell = event.target.closest('.square');
    if (!cell || !playable || event.button || pointer.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = {square:cell.dataset.square, id:event.pointerId,
      x:event.clientX, y:event.clientY, size:cell.getBoundingClientRect().width};
  }
  function move(event) {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId || !mine(drag.square)) return;
    if (!drag.moving) {
      if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6) return;
      drag.moving = true;
      select(drag.square);
      clearFeedback();
    }
    const p = game.get(drag.square);
    setGhost({id:p.color+p.type, style:{width:drag.size, height:drag.size, left:event.clientX, top:event.clientY}});
  }
  function release() {
    pointer.current = null;
    setGhost(null);
  }
  function up(event) {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId) return;
    release();
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('.square')?.dataset.square;
    if (drag.moving && target && target !== drag.square) {
      select(null);
      attempt(drag.square,target);
    } else if (!drag.moving && drag.square === target) click(target);
  }

  return <div className="surface">
    <div id="board" aria-label="Шахівниця" onPointerDown={down} onPointerMove={move}
      onPointerUp={up} onLostPointerCapture={release}>
      {order.map((square,index) => {
        const x = index%8, y = Math.floor(index/8);
        const p = game.get(square);
        const label = p ? (p.color === 'w' ? 'білі' : 'чорні') + ', ' + names[p.type] : '';
        const classes = ['square'];
        if ((x+y)%2) classes.push('dark');
        if (square === previous?.from || square === previous?.to) classes.push('recent');
        if (square === selected) classes.push('chosen');
        if (square === feedback?.square) classes.push('failed');
        if (legal.has(square)) classes.push(p ? 'capture' : 'dot');
        if (playable && mine(square)) classes.push('mine');
        return <button key={square} className={classes.join(' ')} data-square={square}
          aria-label={(square + ' ' + label).trim()} onClick={e => { if (!e.detail) click(square); }}>
          {p && !(ghost && selected === square) && <Piece id={p.color + p.type}/>}
          {prefs.coords && !x && <span className="rank">{square[1]}</span>}
          {prefs.coords && y === 7 && <span className="file">{square[0]}</span>}
        </button>;
      })}
    </div>
    {ghost && <Piece id={ghost.id} className="piece ghost" style={ghost.style}/>}
    {guide && <Guide move={guide} order={order}/>}
  </div>;
}
