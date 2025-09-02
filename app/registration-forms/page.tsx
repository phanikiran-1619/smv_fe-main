import { NavigationBar } from "@/components/navigation-bar";
import { RegistrationGrid } from "@/components/registration-grid";

export default function RegistrationForms() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,215,0,0.2)_0%,_rgba(0,0,0,0)_70%)] pointer-events-none" />
      <div className="relative">
        <NavigationBar />
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
              Registration-Forms
            </h1>
            {/* <p className="mt-3 text-lg text-gray-300 max-w-md mx-auto">
              Select a registration form to manage students, schools, routes, and more.
            </p> */}
          </div>
          <RegistrationGrid />
        </div>
      </div>
    </main>
  );
}