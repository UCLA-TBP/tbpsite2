import React, { useState, useEffect, useRef } from "react";
import {
  alpha,
  AppBar,
  Button,
  Container,
  Grid,
  Link,
  Menu,
  MenuItem,
  useMediaQuery,
} from "@mui/material";
import styled from "@emotion/styled";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import MenuIcon from "@mui/icons-material/Menu";
import LoginForm from "./LoginForm";
import LogoutButton from "./LogoutButton";

const NavButton = styled(Button)(({ theme }) => ({
  color: `${theme.palette.text.secondary} !important`,
  "&:hover": {
    color: "white !important",
  },
}));

const DropDownItemLink = ({
  name,
  destination,
  handleDropDownClose,
  centerOnElement,
}) => {
  return (
    <Link href={`/${destination}`} underline="none">
      <MenuItem
        sx={{
          color: (theme) => theme.palette.text.secondary,
          "&:hover": {
            color: (theme) => alpha(theme.palette.text.secondary, 0.6),
          },
          fontSize: ".9rem",
          mt: { xs: -2.5, sm: 0 },
        }}
        onClick={() => {
          handleDropDownClose();
          // if (destination[0] === '#') centerOnElement(destination.slice(1));
        }}
      >
        {name}
      </MenuItem>
    </Link>
  );
};

class DropDownItemData {
  constructor(name, destination) {
    this.name = name;
    this.destination = destination;
  }
}

class DropDownHeader {
  constructor(id, title, destination, entries = []){
    this.id = id;
    this.title = title;
    this.entries = entries;
    this.destination = destination;
  }
}

const DefaultHeaders = [
  new DropDownHeader("about", "About", "/",
    [ new DropDownItemData("Who We Are", "#who-we-are"),
      new DropDownItemData("Becoming a Member", "#becoming-a-member"),
      new DropDownItemData("Activities", "#activities"),
      new DropDownItemData("Awards", "#awards"),
      new DropDownItemData("Engineering Faculty", "#faculty-list"),
      new DropDownItemData("Contact", "#footer"),
    ]
  ),
  new DropDownHeader("events", "Events", "/events"),
  new DropDownHeader("tutoring", "Tutoring", "/tutoring"),
  new DropDownHeader("review-sessions", "Review Sessions", "/review-sessions"),
  new DropDownHeader("team", "Our Team", "/team"),
]


const MobileMenuEntries = [];
DefaultHeaders.forEach((header) => {
  if (header.entries.length === 0) {
    MobileMenuEntries.push(
      new DropDownItemData(header.title, header.destination.slice(1))
    );
  }
});
DefaultHeaders.forEach((header) => {
  header.entries.forEach((entry) => MobileMenuEntries.push(entry));
});

const AdminDropDownEntries = [
  new DropDownItemData("ADMIN"),
  new DropDownItemData("Manage Users", "admin/manage_users"),
];

const OfficerDropDownEntries = [
  new DropDownItemData("OFFICER"),
  new DropDownItemData("Candidate Tracker", "officer/candidate_tracker"),
  new DropDownItemData("Set Tutoring Phrase", "officer/tutoring_phrase"),
  new DropDownItemData(
    "Candidate Spreadsheet",
    "officer/candidate_spreadsheet"
  ),
  new DropDownItemData("Manage Review Sessions", "officer/review_sessions"),
  // new DropDownItemData('Admin Panel', '#!'),
  // new DropDownItemData('Candidates', '#!'),
  // new DropDownItemData('Active members', '#!'),
  // new DropDownItemData('Requirement Attendance', 'profile/requirements'),
  // new DropDownItemData('All Profiles', '#!'),
  // new DropDownItemData('Tutoring', '#!'),
  // new DropDownItemData('Downloads', '#!'),
  // new DropDownItemData('Wiki', '#!'),
  // new DropDownItemData('MEMBER SERVICES'),
  // new DropDownItemData('Profile', 'profile'),
  // new DropDownItemData('Testbank', 'profile/upload_test'),
  // new DropDownItemData('Log Out', '#!'),
];

const MemberDropDownEntries = [
  new DropDownItemData("MEMBER SERVICES"),
  new DropDownItemData("Testbank", "members/testbank"),
  new DropDownItemData("Profile", "members/Profile"),
];

const CandidateDropDownEntries = [
  new DropDownItemData("CANDIDATE SERVICES"),
  new DropDownItemData("Induction Progress", "candidates/induction-progress"),
];

const UniversalDropDownEntries = [new DropDownItemData("logout")];

function Navbar({ authenticatedUser, setAuthenticatedUser }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [dropDownItems, setDropDownItems] = useState([]);
  const dropDownEntered = useRef(false);
  const [dropDownParent, setDropDownParent] = useState(null);
  const [userDropDownEntries, setUserDropDownEntries] = useState([]);

  const isMobileView = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const dropDownRef = useRef(null);
  const navbarRef = useRef(null);

  useEffect(() => {
    const targetId = window.location.href.match(/#.*$/)?.at(0).slice(1);
    centerOnElement(targetId);
    // eslint-disable-next-line
  }, [window.location.href]);

  useEffect(() => {
    const userPosition = authenticatedUser?.position;
    switch (userPosition) {
      case "admin":
        setUserDropDownEntries([
          ...AdminDropDownEntries,
          ...OfficerDropDownEntries,
          ...MemberDropDownEntries,
          ...UniversalDropDownEntries,
        ]);
        break;
      case "officer":
        setUserDropDownEntries([
          ...OfficerDropDownEntries,
          ...MemberDropDownEntries,
          // ...CandidateDropDownEntries,
          ...UniversalDropDownEntries,
        ]);
        break;
      case "member":
        setUserDropDownEntries([
          ...MemberDropDownEntries,
          // ...CandidateDropDownEntries,
          ...UniversalDropDownEntries,
        ]);
        break;
      case "candidate":
        setUserDropDownEntries([
          ...CandidateDropDownEntries,
          ...UniversalDropDownEntries,
        ]);
        break;
      default:
        setUserDropDownEntries([]);
        break;
    }
  }, [authenticatedUser]);

  useEffect(() => {
    // Close the dropdown on any click outside it (and outside the navbar,
    // whose buttons toggle it themselves). The click still reaches the page.
    const handleClickAway = (e) => {
      if (!Boolean(anchorEl)) return;
      const inNavbar = navbarRef.current?.contains(e.target);
      const inDropDown = e.target.closest(".MuiMenu-paper");
      if (!inNavbar && !inDropDown) handleDropDownClose();
    };
    window.addEventListener("mousedown", handleClickAway);
    return () => {
      window.removeEventListener("mousedown", handleClickAway);
    };
  }, [anchorEl]);

  const centerOnElement = (targetId) => {
    if (targetId) {
      const target = document.getElementById(targetId);
      if (target)
        target.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "center",
        });
    }
  };

  const handleDropDown = (e, items, dropDownParent) => {
    if (!items.length) {
      handleDropDownClose();
      return;
    }
    setAnchorEl(e.currentTarget);
    setDropDownItems(items);
    setDropDownParent(dropDownParent);
  };

  const handleDropDownClose = () => {
    setAnchorEl(null);
    setDropDownParent(null);
    dropDownEntered.current = false;
  };

  return (
    <AppBar
      ref={navbarRef}
      position="fixed"
      sx={{
        backgroundColor: (theme) => theme.palette.primary.main,
        boxShadow: 0,
      }}
    >
      <Grid
        container
        direction="row"
        justifyContent="flex-end"
        spacing={isMobileView ? 0 : 1.5}
        sx={{ px: { xs: 0.5, md: 3 }, py: 1.5 }}
      >
        <Grid
          item
          sx={
            isMobileView
              ? {
                  position: "absolute",
                  left: "12px",
                }
              : { mr: "auto" }
          }
        >
          <Button
            color="inherit"
            variant="text"
            size="large"
            sx={{ "&:hover": { bgcolor: "transparent" } }}
            onClick={() => {
              window.location = "/#intro";
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <img
              className="navbar-logo"
              src="/tbp-logo.png"
              alt="tbp-logo"
              height="25"
            />
            &nbsp;
            {isMobileView ? "TBP | UCLA" : " Tau Beta Pi | UCLA"}
          </Button>
        </Grid>
        {isMobileView ? (
          <Grid item>
            <NavButton
              variant="text"
              size="large"
              onClick={
                dropDownParent === "mobile"
                  ? handleDropDownClose
                  : (e) => {
                      handleDropDown(e, MobileMenuEntries, "mobile");
                    }
              }
            >
              Menu <MenuIcon />
            </NavButton>
          </Grid>
        ) : (
          DefaultHeaders.map( (header) =>  (
            <Grid item key={header.id}>
            <NavButton
            variant="text"
            size="large"
            href={header.destination || undefined}
             onClick={
              dropDownParent === header.id
                ? handleDropDownClose
                : (e) => {
                    handleDropDown(e, header.entries, header.id);
                  }
            }
            onMouseEnter={(e) => {
              handleDropDown(e, header.entries, header.id);
             }}
          >
            {header.title}
            {header.entries.length > 0 && <KeyboardArrowDownIcon />}
          </NavButton>
          </Grid>)
        ))}
        {authenticatedUser ? (
          <Grid item>
            <NavButton
              variant="text"
              size="large"
              onClick={
                dropDownParent === "user"
                  ? handleDropDownClose
                  : (e) => {
                      handleDropDown(e, userDropDownEntries, "user");
                    }
              }
              onMouseEnter={(e) => {
                handleDropDown(e, userDropDownEntries, "user");
              }}
            >
              {authenticatedUser.name.first} <PersonOutlineIcon />
            </NavButton>
          </Grid>
        ) : (
          <Grid item>
            <NavButton
              variant="text"
              size="large"
              onClick={
                dropDownParent === "user"
                  ? handleDropDownClose
                  : (e) => {
                      handleDropDown(
                        e,
                        [new DropDownItemData("login")],
                        "user"
                      );
                    }
              }
              onMouseEnter={(e) => {
                handleDropDown(e, [new DropDownItemData("login")], "user");
              }}
            >
              log in <PersonOutlineIcon />
            </NavButton>
          </Grid>
        )}
      </Grid>
      <Menu
        ref={dropDownRef}
        sx={{
          mt: "54px",
          pointerEvents: "none",
          "& .MuiMenu-paper": { pointerEvents: "auto" },
        }}
        anchorEl={anchorEl}
        anchorOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        open={Boolean(anchorEl)}
        onClose={handleDropDownClose}
        disableEnforceFocus
        // Don't cover the page with an invisible click-blocking layer or lock
        // scrolling; clicks outside are handled by handleClickAway above.
        hideBackdrop
        disableScrollLock
        disableAutoFocus
        disableRestoreFocus
      >
        <Container
          disableGutters
          sx={{ py: 1, pl: 1, pr: 3 }}
          onMouseEnter={() => {
            dropDownEntered.current = true;
          }}
        >
          {dropDownItems.map((item, idx) => {
            if (item.destination)
              return (
                <DropDownItemLink
                  key={item.name}
                  name={item.name}
                  destination={item.destination}
                  handleDropDownClose={handleDropDownClose}
                  centerOnElement={centerOnElement}
                />
              );
            if (item.name === "login")
              return (
                <LoginForm
                  key={item.name}
                  loginCallback={(res) => {
                    setAuthenticatedUser(res.data.user);
                    handleDropDownClose();
                  }}
                />
              );
            if (item.name === "logout")
              return (
                <LogoutButton
                  key={item.name}
                  logoutCallback={() => {
                    setAuthenticatedUser(null);
                    handleDropDownClose();
                  }}
                />
              );
            return (
              <MenuItem
                key={item.name}
                disabled
                sx={{
                  "&.Mui-disabled": {
                    color: (theme) => theme.palette.text.primary,
                    opacity: 1,
                  },
                  mt: { xs: -0.5, sm: idx > 0 ? 2 : 0 },
                  fontSize: ".9rem",
                }}
              >
                {item.name}
              </MenuItem>
            );
          })}
        </Container>
      </Menu>
    </AppBar>
  );
}

export default Navbar;
