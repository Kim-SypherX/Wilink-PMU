import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import Header from './Header';

export default function AdminLayout() {
    return (
        <div className="app-layout">
            <AdminSidebar />
            <Header />
            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}
