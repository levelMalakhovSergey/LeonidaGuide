import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("weapons");
export const generateMetadata = pointMetadata("weapons");
export default pointPage("weapons");
