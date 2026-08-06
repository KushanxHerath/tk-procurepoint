import React from 'react'

function TableRow() {
  return (
    <div className="container-tr">
      <div className='row al' style={{flexGrow:0, width:'50px'}}>01</div>
      <div className='row al' style={{flexGrow:1}}>Rubber</div>
      <div className='row ac' style={{flexGrow:0, width:'150px'}}>12.5</div>
      <div className='row ac' style={{flexGrow:0, width:'150px'}}>400.00</div>
      <div className='row ar' style={{flexGrow:0, width:'200px'}}>{400.00*12.5}</div>
    </div>
  )
}

export default TableRow