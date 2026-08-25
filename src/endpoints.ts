import { createContext } from "react";

const API = "/api/";

export const Waiting = 0, Building = 1, Concretised = 2, Failed = 3;
export const Softpack = 0, Module = 1;

export function statusToString(s: number): string {
  switch (s) {
    case 0:
      return "Waiting"
    case 1:
      return "Building"
    case 2:
      return "Ready"
    case 3:
      return "Failed"
  }

  return "Unknown"
};

export function typeToString(s: number): string {
  switch (s) {
    case 0:
      return "Softpack"
    case 1:
      return "Module"
  }

  return "Unknown"
}

export type Environment = {
  name: string;
  path: string;
  version: number;
  description: string;
  created: number;
  hidden: boolean;
  tags: Tag[];
  packages: Package[];
  type: number;
  status: number;
  buildstart: number;
  buildend: number;
  failure_reason?: string;
  requester: string;
  readme: string;
};

export type Tag = {
  name: string;
}

export type Package = {
  name: string;
  version: string;
  description?: string;
  interpreter?: boolean;
};

export type PackageVersions = {
  name: string;
  versions: string[];
};

export type RequestedRecipe = {
  name: string;
  version: string;
  url: string;
  details: string;
  requester: string;
};

export const PackagesContext = createContext<PackageVersions[]>([]);

export const EnvironmentsContext = createContext<[Environment[], () => void, boolean]>([
  [],
  () => {},
  false,
]);

export const UserContext = createContext<{
  username: string;
  groups: string[];
}>({ username: "", groups: [] });

export const RequestedRecipesContext = createContext<
  readonly [RequestedRecipe[], () => void]
>([[], () => {}]);

export const BuildStatusContext = createContext<number | null>(null);

const handle = async (r: Response) => {
  const contentType = r.headers.get("Content-Type") ?? "";

  if (!r.ok) {
    const message = contentType.includes("application/json")
      ? await r.json().then((o) => o.error ?? `HTTP ${r.status}`)
      : await r.text();

    throw new Error(message || `HTTP ${r.status}`);
  }

  if (contentType.includes("application/json")) {
    return r.json();
  }

  return r.text();
},


sendData = (path: string, params: unknown) =>
fetch(API + path, {
  method: "post",
  body: JSON.stringify(params),
  headers: { "Content-Type": "application/json" },
}).then(handle);

export function getEnvironments(): Promise<Environment[]> {
  return fetch(API + "get-environments").then(handle);
}

export function createEnvironment(
  name: string,
  path: string,
  description: string,
  packages: Package[],
  username: string,
  tags: Tag[],
): Promise<string> {
  return sendData("create-environment", {
    name,
    path,
    description,
    packages,
    username,
    tags,
  });
}

export function addTag(
  name: string,
  path: string,
  version: number,
  value: string,
): Promise<string> {
  return sendData("add-tag", { name, path, version, value });
}

export function setHidden(
  name: string,
  path: string,
  version: number,
  value: boolean,
): Promise<string> {
  return sendData("set-hidden", { name, path, version, value });
}

export function getPackages(): Promise<PackageVersions[]> {
  return fetch(API + "package-collection").then(handle);
}

export function getGroups(username: string): Promise<string[]> {
  return sendData("groups", username);
}

export function getRequestedRecipes(): Promise<RequestedRecipe[]> {
  return fetch(API + "requested-recipes").then(handle);
}

export function getBuildStatus(): Promise<number> {
  return fetch(API + "build-status", { method: "post" }).then((j) =>
    j.json(),
  );
}

export function getPackageDescription(
  recipe: string,
): Promise<string> {
  return sendData("get-recipe-description", recipe );
}

export function requestRecipe(
  name: string,
  version: string,
  url: string,
  details: string,
  requester: string,
): Promise<void> {
  return sendData("request-recipe", {
    name,
    version,
    url,
    details,
    requester,
  });
}
