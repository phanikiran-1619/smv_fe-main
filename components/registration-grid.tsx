"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/card";

const registrationForms = [
  {
    id: "students",
    title: "Students",
    icon: "/assets/student.png",
    href: "/registration/student",
  },
  {
    id: "school",
    title: "School",
    icon: "/assets/school2.png",
    href: "/registration/school",
  },
  {
    id: "driver",
    title: "Driver",
    icon: "/assets/driver.png",
    href: "/registration/driver",
  },
  {
    id: "attender",
    title: "Attender",
    icon: "/assets/attender.png",
    href: "/registration/attender",
  },
  {
    id: "admins",
    title: "Admins",
    icon: "/assets/admin.png",
    href: "/registration/admin",
  },
  {
    id: "routes",
    title: "Routes",
    icon: "/assets/routes.png",
    href: "/registration/routes",
  },
  {
    id: "route-point",
    title: "Route-Point",
    icon: "/assets/route-point.png",
    href: "/registration/route-point",
  },
  {
    id: "parent",
    title: "Parent",
    icon: "/assets/parents.png",
    href: "/registration/parent",
  },
];

export function RegistrationGrid() {
  const router = useRouter();

  const handleCardClick = (href: string) => {
    router.push(href); // Navigate immediately without delay
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {registrationForms.map((form) => (
        <Card
          key={form.id}
          className="relative bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-600 rounded-xl shadow-md transition-all duration-300 group hover:-translate-y-1 hover:shadow-lg cursor-pointer"
          onClick={() => handleCardClick(form.href)}
        >
          <div className="relative flex flex-col items-center justify-center p-8">
            <div className="relative w-24 h-24 mb-4">
              <Image
                src={form.icon}
                alt={form.title}
                fill
                className="object-contain rounded-full border-4 border-gray-600 group-hover:border-yellow-400 transition-colors duration-300"
              />
            </div>
            <h2 className="text-xl font-semibold text-white text-center group-hover:text-yellow-400 transition-colors duration-300 tracking-tight">
              {form.title}
            </h2>
          </div>
        </Card>
      ))}
    </div>
  );
}