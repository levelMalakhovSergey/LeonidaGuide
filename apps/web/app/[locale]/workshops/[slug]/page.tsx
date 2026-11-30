import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("workshops");
export const generateMetadata = pointMetadata("workshops");
export default pointPage("workshops");
