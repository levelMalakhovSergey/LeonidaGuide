import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("gangs");
export const generateMetadata = pointMetadata("gangs");
export default pointPage("gangs");
