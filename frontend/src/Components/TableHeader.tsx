import './TableHeader.css'

function TableHeader() {
  const columns = [
    {colName : "No" , width: '50px' , flex : 0, alignment: "al"},
    {colName : "Item Name" , width: null , flex : 1, alignment: "al"},
    {colName : "Qty " , width: '150px' , flex : 0, alignment: "ac"},
    {colName : "Billed U.Price " , width: '150px' , flex : 0, alignment: "ac"},
    {colName : "Total " , width: '200px' , flex : 0, alignment: "ar"}
  ]
  return (
    <div className="container-th">
      columns.map()
      <div className='col al' style={{flexGrow:0, width:'50px'}}>No</div>
      <div className='col al' style={{flexGrow:1}}>Item Name</div>
      <div className='col ac' style={{flexGrow:0, width:'150px'}}>Qty</div>
      <div className='col ac' style={{flexGrow:0, width:'150px'}}>Billed U.Price</div>
      <div className='col ar' style={{flexGrow:0, width:'200px'}}>Total</div>
    </div>
  )
}

export default TableHeader