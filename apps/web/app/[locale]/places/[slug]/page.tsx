import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("places");
export const generateMetadata = pointMetadata("places");
export default pointPage("places");
