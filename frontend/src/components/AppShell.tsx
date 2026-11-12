import Header from './layouts/Header.tsx'
import Footer from './layouts/Footer.tsx'
import { Outlet } from 'react-router-dom'


const AppShell = () => {
    return (
        <div className="AppShell min-h-screen flex flex-col relative overflow-x-hidden">
            <Header />
            <main className="w-full">
                <Outlet />
            </main>
            <Footer />
        </div>
    )
}

export default AppShell;