import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("collectibles");
export const generateMetadata = pointMetadata("collectibles");
export default pointPage("collectibles");
