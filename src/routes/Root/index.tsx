import { useEffect, useState } from "react";
import ErrorIcon from "@mui/icons-material/Error";
import { InputAdornment, TextField } from "@mui/material";
import { Tooltip } from '../../components/Tooltip';
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useLocalStorage } from "@uidotdev/usehooks";
import { NavLink, Outlet } from "react-router-dom";
import Logo from '../../../softpack.svg';

import { AvailableTagsContext } from "../../components/AvailableTagsContext";
import { recipeDescriptionContext } from "../../components/ViewEnvironments/Drawer";
import { HelpIcon } from "../../components/HelpIcon";
import Menu from "../../components/Menu";

import { BuildStatusContext, Environment, EnvironmentsContext, getBuildStatus, getEnvironments, getGroups, getPackageDescription, getPackages, getRequestedRecipes, PackagesContext, PackageVersions, RequestedRecipe, RequestedRecipesContext, UserContext } from "../../endpoints";
import { compareEnvironments } from "../../strings";
import { ErrorSnackbar } from "../../utils/ErrorSnackbar";

// getAvailableTags returns all tags, including duplicates, currently used by
// the passed environments.
function getAvailableTags(environments: Environment[]): string[] {
  return environments.flatMap(e => e.tags.map(e => e.name));
}

let recipesTimer = -1 as unknown as NodeJS.Timeout,
  environmentsTimer = -1 as unknown as NodeJS.Timeout;

const Root = () => {
  const [username, setUsername] = useLocalStorage("username", "");
  const [groups, setGroups] = useState<string[]>([]);
  useEffect(() => {
    getGroups(username)
      .then(setGroups)
      .catch(() => setGroups([]));
  }, [username])

  const error = groups.length == 0
    ? "Invalid username"
    : null;

  const { showError, snackbar } = ErrorSnackbar();

  const [requested, setRequested] = useState<RequestedRecipe[]>([]),
    [loadRequestedRecipes, setLoadRequestRecipes] = useState({}),
    [refetchEnvironments, setRefetchEnvironments] = useState({}),
    updateRequestedRecipes = () => setLoadRequestRecipes({}),
    updateEnvironments = () => setRefetchEnvironments({}),
    [recipeDescriptions, setRecipeDescriptions] = useState<Record<string, string>>({}),
    getRecipeDescription = (recipe: string) => {
      if (recipe in recipeDescriptions) {
        return;
      }

      getPackageDescription(recipe)
        .catch(() => "Unknown Module Package")
        .then(desc => {
          recipeDescriptions[recipe] = desc;
          setRecipeDescriptions({ ...recipeDescriptions });
        })
    };


  const [buildStatuses, setBuildStatuses] = useState<number | null>(null);
  useEffect(() => {
    getBuildStatus().then(setBuildStatuses).catch((error) => {
      showError(error);
      console.error(error);
    }
    );
  }, []);

  const [packageList, setPackageList] = useState<PackageVersions[]>([]);
  useEffect(() => {
    getPackages()
      .then(data => setPackageList(data))
      .catch((error) => {
        showError(error);
      });
  }, []);


  const [environmentsList, setEnvironmentsList] = useState<Environment[]>([]);
  const [environmentsFetched, setEnvironmentsFetched] = useState<boolean>(false);

  useEffect(() => {
    clearTimeout(environmentsTimer);

    const loadEnvironments = async () => {
      try {
        setEnvironmentsFetched(false);
        const data = await getEnvironments();
        setEnvironmentsList(data.sort((a, b) => compareEnvironments(a, b)));
        setEnvironmentsFetched(true);
      } catch (error) {
        console.error(error);
        showError(error);
      } finally {
        environmentsTimer = setTimeout(updateEnvironments, 30000);
      }
    };

    loadEnvironments();
  }, [refetchEnvironments]);

  const availableTags = [
    ...new Set(getAvailableTags(environmentsList)),
  ];

  useEffect(() => {
    clearTimeout(recipesTimer);

    const loadRecipes = async () => {
      try {
        const r = await getRequestedRecipes();
        setRequested(r);
      } catch (err) {
        console.error(err);
      } finally {
        recipesTimer = setTimeout(updateRequestedRecipes, 10000);
      }
    };

    loadRecipes();
  }, [loadRequestedRecipes]);

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
        color="inherit"
      >
        {snackbar}
        <Toolbar style={{ paddingLeft: "20px" }}>
          <Box display="contents" component={NavLink} to="/">
            <img
              alt="SoftPack"
              src={Logo}
              style={{ height: "3em", paddingRight: "1em" }}
            />
            <Typography variant="h3">
              SoftPack
            </Typography>
          </Box>
          <Menu />
          <Typography pr={1} ml={2}>Username:</Typography>
          <TextField
            variant="standard"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  {error && username.length > 0 ? (
                    <Tooltip title={error}>
                      <ErrorIcon
                        sx={{
                          color: "rgba(255, 51, 84, 0.7)",
                          padding: "0 0 0 8px",
                          fontSize: "25px",
                        }}
                      />
                    </Tooltip>
                  ) : (
                    <HelpIcon title={"Enter your username"} />
                  )}
                </InputAdornment>
              ),
            }}
          ></TextField>
        </Toolbar>
      </AppBar>
      <recipeDescriptionContext.Provider value={[recipeDescriptions, getRecipeDescription]}>
        <PackagesContext.Provider value={packageList}>
          <EnvironmentsContext.Provider value={[environmentsList, updateEnvironments, environmentsFetched]}>
            <BuildStatusContext.Provider value={buildStatuses}>
              <UserContext.Provider value={{ username, groups }}>
                <RequestedRecipesContext.Provider value={[requested, updateRequestedRecipes]}>
                  <AvailableTagsContext.Provider value={availableTags}>
                    <Box component="main" sx={{ mx: 2, width: "100%" }}>
                      <Toolbar />
                      <Outlet />
                    </Box>
                  </AvailableTagsContext.Provider>
                </RequestedRecipesContext.Provider>
              </UserContext.Provider>
            </BuildStatusContext.Provider>
          </EnvironmentsContext.Provider>
        </PackagesContext.Provider>
      </recipeDescriptionContext.Provider>
    </Box>
  );
};

export default Root;
