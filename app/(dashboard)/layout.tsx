import { Navbar } from "./_components/navbar";
import { OrgSidebar } from "./_components/org-sidebar";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout = ({
  children,
}: DashboardLayoutProps) => {
  return (
    <main className="h-full flex bg-[#F7F7F5]">
      <OrgSidebar />
      <div className="h-full flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Navbar />
        {children}
      </div>
    </main>
  );
};

export default DashboardLayout;
