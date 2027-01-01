import { permanentRedirect } from "next/navigation";

export default function RemovedDepartmentPage(): never {
  permanentRedirect("/shop");
}
