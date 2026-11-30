import { pointMetadata, pointPage, pointStaticParams } from "@/components/point/PointPage";

export const dynamicParams = false;
export const generateStaticParams = pointStaticParams("meteorites");
export const generateMetadata = pointMetadata("meteorites");
export default pointPage("meteorites");
