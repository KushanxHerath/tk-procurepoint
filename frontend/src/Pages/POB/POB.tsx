import ButtonList from '../../Layouts/ButtonList/ButtonList'
import './POB.css'

function POB() {
  const TableHeader = ()=>(
    <div className="container-th">
      <div className='col al' style={{flexGrow:0, width:'50px'}}>No</div>
      <div className='col al' style={{flexGrow:1}}>Item Name</div>
      <div className='col ac' style={{flexGrow:0, width:'150px'}}>Qty</div>
      <div className='col ac' style={{flexGrow:0, width:'150px'}}>Billed U.Price</div>
      <div className='col ar' style={{flexGrow:0, width:'200px'}}>Total</div>
    </div>
  )

  const TableRow = ()=>(
    <div className="container-tr">
      <div className='row al' style={{flexGrow:0, width:'50px'}}>01</div>
      <div className='row al' style={{flexGrow:1}}>Rubber</div>
      <div className='row ac' style={{flexGrow:0, width:'150px'}}>12.5</div>
      <div className='row ac' style={{flexGrow:0, width:'150px'}}>400.00</div>
      <div className='row ar' style={{flexGrow:0, width:'200px'}}>{400.00*12.5}</div>
    </div>
  )
  return (
    <>
      <ButtonList>
        <button className="btn orng">+ Add Item</button>
        <div style={{flexGrow:1}}></div>
        <button className="btn bo">Save as Draft</button>
        <button className="btn bo">Create New Bill</button>
        <button className="btn orng lft">Save & Print</button>
      </ButtonList>
      <div className="container-table">
        <TableHeader/>
        <TableRow/>
        <TableRow/>
        <TableRow/>
      </div>
    </>
  )
}

export default POB