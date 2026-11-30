import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("robberies");
export const generateMetadata = pointMetadata("robberies");
export default pointPage("robberies");
