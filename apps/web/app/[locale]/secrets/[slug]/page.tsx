import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("secrets");
export const generateMetadata = pointMetadata("secrets");
export default pointPage("secrets");
