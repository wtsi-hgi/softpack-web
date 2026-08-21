import { recipeDescriptionContext, wrapIfInterpreted } from "../Drawer";
import { useContext } from "react";
import { Masonry } from "@mui/lab";
import { Tooltip } from '../../Tooltip';
import { Environment, Package } from "../../../endpoints";
import { formatTime, ordinal } from "../utils/build";
import { LinearProgress } from "@mui/material";
import { typeToString, statusToString, Softpack, Building, Failed } from "../../../endpoints";

type EnvironmentTableProps = {
  environments: Environment[];
  highlightPackages?: Package[];
  setSelectedEnv: (v: Environment) => void;
  buildAverage: number | null;
};

function toTitle(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function EnvironmentTable(props: EnvironmentTableProps) {
  const environments = props.environments,
    [recipeDescriptions, getRecipeDescription] = useContext(recipeDescriptionContext);

  const allHighlightedPackages = new Set<string>();
  props.highlightPackages?.forEach(({ name, version }) => {
    allHighlightedPackages.add(version ? `${name}@${version}` : name);
  });

  return (
    <>
      <Masonry id="environments" columns={{ sm: 1, md: 2, lg: 2, xl: 3 }} spacing={2}>
        {environments.map((env) => {
          const highlightPackages: Package[] = [];
          const normalPackages: Package[] = [];
          env.packages
            .forEach((pkg) => {
              // const matchCandidate = highlightedPackageVersions.get(pkg.name);
              // if (matchCandidate === null || pkg.version === matchCandidate) {
              const highlight =
                allHighlightedPackages.has(pkg.name) ||
                allHighlightedPackages.has(`${pkg.name}@${pkg.version}`);
              if (highlight) {
                highlightPackages.push(pkg);
              } else {
                normalPackages.push(pkg);
              }
            });
          return (
            <li
              key={`${env.path}/${env.name}`}
              className={typeToString(env.type) + " " + statusToString(env.status)}
              onClick={() => props.setSelectedEnv(env)}
            >
              <Tooltip title={toTitle(statusToString(env.status))} placement="top">
                <span className={"colourBar " + statusToString(env.status)} />
              </Tooltip>
              <Tooltip title={
                env.type === Softpack
                  ? "Built with SoftPack"
                  : "Generated from module (not reproducible)"
              }
                placement="left">
                <span className="type">{env.type === Softpack ? "S" : "M"}</span>
              </Tooltip>
              <h2>{env.name}</h2>
              <ul>
                {env.path.split("/").map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
              <ul>
                {env.tags.map((tag, i) => (
                  <li key={i}>{tag.name}</li>
                ))}
              </ul>
              <div>{env.description.split("\n")[0]}</div>
              <ul>
                {highlightPackages.map((pkg) => wrapIfInterpreted(env, pkg,
                  <li key={pkg.name + "@" + pkg.version} className={"selected" + (pkg.interpreter ? " interpreter" : "")}>
                    {/* <li key={pkg.name + "@" + pkg.version}> */}
                    {pkg.name + (pkg.version ? `@${pkg.version}` : "")}
                  </li>
                  , recipeDescriptions, getRecipeDescription))}
                {normalPackages.map((pkg) => wrapIfInterpreted(env, pkg,
                  <li key={pkg.name + "@" + pkg.version} className={pkg.interpreter ? "interpreter" : ""}>
                    {/* <li key={pkg.name + "@" + pkg.version}> */}
                    {pkg.name + (pkg.version ? `@${pkg.version}` : "")}
                  </li>
                  , recipeDescriptions, getRecipeDescription))}
              </ul>
              {(env.status === Failed) &&
                <div style={{ fontSize: "1.1em", fontWeight: "bold", backgroundColor: env.failure_reason === "concretization" ? "#fd0" : "#faa", borderRadius: "1em", textAlign: "center", "padding": "0.5em 0" }}>{env.failure_reason === "concretization" ?
                  "Version Conflict: Try relaxing which versions you've specified." :
                  "Build Error: Contact your softpack administrator."}</div>
              }
              {env.status === Building && (() => {
                // const estimate = estimateWaitForEnv(`${env.path}/${env.name}`, props.buildAverage!, 3);
                // const estimate = props.buildAverage;

                // if (!estimate) return null;

                console.log("now:", formatTime(Date.now()));
                console.log("Env build start:", env.buildstart);

                return (
                  <>
                    <LinearProgress style={{ borderTopRightRadius: "4px", borderTopLeftRadius: "4px" }} />
                    <div className="queue">
                      {/* {env.status === Building ? ( */}
                      <>
                        <b>Build in progress</b>
                        <div>Running for {formatTime((Date.now() / 1000) - env.buildstart)}</div>

                      </>
                      {/* ) : <></>} */}
                    </div>
                  </>
                );
              })()}
            </li>
          );
        })}
      </Masonry>
    </>
  );
}

export default EnvironmentTable;
