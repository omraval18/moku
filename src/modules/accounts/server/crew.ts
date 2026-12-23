import "server-only";
import { jsonFile } from "@/shared/server";
import { type Crew, defaultCrew } from "../contract";

const file = () => jsonFile<Crew>(["crew"], defaultCrew);

export const getCrew = () => file().read();

export const setCrew = (crew: Crew) => file().update(() => crew);
