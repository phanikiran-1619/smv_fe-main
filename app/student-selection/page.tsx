import { NavigationBar } from "@/components/navigation-bar";
import { StudentGrid } from "@/components/student-grid";

export default function StudentSelection() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,215,0,0.2)_0%,_rgba(0,0,0,0)_70%)] pointer-events-none" />
      <div className="relative">
        <NavigationBar />
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
              Select a Student
            </h1>
            <p className="mt-3 text-lg text-gray-300 max-w-md mx-auto">
              Choose a student to track their route.
            </p>
          </div>
          <StudentGrid />
        </div>
      </div>
    </main>
  );
}