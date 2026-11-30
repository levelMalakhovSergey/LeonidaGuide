import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("vehicles");
export const generateMetadata = pointMetadata("vehicles");
export default pointPage("vehicles");
