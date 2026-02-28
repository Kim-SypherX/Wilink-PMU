import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="app-layout">
            <Sidebar />
            <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
