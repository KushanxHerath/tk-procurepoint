import './Header.css'

function Header() {

    const LogoSection = () => (        
        <div className='container-logo'>
            <div className='div-logo'>
                <div className="logo"></div>
            </div>
            <div className="div-company-name">TK ProcurePoint</div>
        </div>
    )

    // const ProfileSection = () =>

    return (
        <div className="container-header">
            <LogoSection/>
            <div className="container-profile">
                <div className="div-pfp">
                    <div className="pfp"></div>
                </div>
                <div className="div-username">
                    <div className="username">Kushan Herath</div>
                    <div className="role">Owner</div>
                </div>
            </div>
        </div>
    )
}

export default Header