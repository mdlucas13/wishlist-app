const firebaseConfig = {
  apiKey: "AIzaSyDfGgPJbp_r7u2pmCMBf0eh-P0m9ix1rbQ",
  authDomain: "wishlist-app-4dc57.firebaseapp.com",
  projectId: "wishlist-app-4dc57",
  storageBucket: "wishlist-app-4dc57.firebasestorage.app",
  messagingSenderId: "877035972393",
  appId: "1:877035972393:web:83b0bfbe7a54f857717938",
  measurementId: "G-SFH33ZGYRT"
};

/* global firebase */
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
const wishlistsRef = db.collection("wishlists");

const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authMessage = document.getElementById("auth-message");
const signInBtn = document.getElementById("sign-in-btn");
const signUpBtn = document.getElementById("sign-up-btn");
const authNameFields = document.getElementById("auth-name-fields");
const authFirstName = document.getElementById("auth-first-name");
const authLastName = document.getElementById("auth-last-name");
const authSwitchCopy = document.getElementById("auth-switch-copy");
const signedOutView = document.getElementById("signed-out-view");
const signedInView = document.getElementById("signed-in-view");
const profileMenuWrap = document.getElementById("profile-menu-wrap");
const profileButton = document.getElementById("profile-button");
const profileMenu = document.getElementById("profile-menu");
const accountButton = document.getElementById("account-button");
const menuSignOutButton = document.getElementById("menu-sign-out-btn");
const wishlistManagement = document.getElementById("wishlist-management");
const accountView = document.getElementById("account-view");
const accountEmail = document.getElementById("account-email");
const accountFirstName = document.getElementById("account-first-name");
const accountLastName = document.getElementById("account-last-name");
const accountPassword = document.getElementById("account-password");
const accountForm = document.getElementById("account-form");
const accountMessage = document.getElementById("account-message");
const changePasswordButton = document.getElementById("change-password-btn");
const wishlistTabButtons = Array.from(document.querySelectorAll("[data-wishlist-tab]"));
const wishlistTabPanels = Array.from(document.querySelectorAll(".wishlist-tab-panel"));
const myWishlists = document.getElementById("my-wishlists");
const myClaimsList = document.getElementById("my-claims-list");
const shareBlock = document.getElementById("share-block");

const ownerForm = document.getElementById("create-owner-form");
const openLinkForm = document.getElementById("open-link-form");
const addItemForm = document.getElementById("add-item-form");
const addItemMessage = document.getElementById("add-item-message");
const ownerItemHelp = document.getElementById("owner-item-help");
const itemPriceInput = document.getElementById("item-price");
itemPriceInput.addEventListener("input", () => {
  itemPriceInput.value = itemPriceInput.value.replace(/\$/g, "");
});

const wishlistShell = document.getElementById("active-wishlist-shell");
const wishlistOwnerLabel = document.getElementById("wishlist-owner-label");
const wishlistTitleLabel = document.getElementById("wishlist-title-label");
const shareInput = document.getElementById("share-link");
const copyLinkBtn = document.getElementById("copy-link-btn");
const itemsEmpty = document.getElementById("items-empty");
const itemsEmptyTitle = document.getElementById("items-empty-title");
const itemsEmptyCopy = document.getElementById("items-empty-copy");
const itemsList = document.getElementById("items-list");
const noWishlistMessage = document.getElementById("no-wishlist-message");

let currentUser = null;
let creatingAccount = false;
let claimsUnsubscribe = null;
let myClaimsUnsubscribe = null;
const activeWishlistSessionKey = "wishlist.activeSession";

let viewModel = {
  wishlist: null,
  isOwner: false,
  claims: {},
  myClaims: {}
};

function activateWishlistTab(tabName) {
  wishlistTabButtons.forEach((button) => {
    const active = button.dataset.wishlistTab === tabName;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  });
  wishlistTabPanels.forEach((panel) => {
    const active = panel.id === `panel-${tabName}`;
    panel.hidden = !active;
    panel.classList.toggle("hidden", !active);
  });
  shareBlock.classList.toggle("hidden", tabName !== "my-wishlists");
  if (tabName === "my-claims") void loadMyClaims();
}

wishlistTabButtons.forEach((button) => {
  button.addEventListener("click", () => activateWishlistTab(button.dataset.wishlistTab));
});

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

function getWishlistIdFromUrl() {
  return new URLSearchParams(window.location.search).get("w");
}

function buildShareLink(id) {
  const url = new URL(window.location.href);
  url.searchParams.set("w", id);
  return url.toString();
}

function clearWishlistIdFromUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("w");
  window.history.replaceState({}, "", url);
}

function showAuthMessage(message) {
  authMessage.textContent = message || "";
  authMessage.classList.toggle("auth-error", Boolean(message));
}

function getAuthErrorMessage(error) {
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(error.code)) {
    return "Incorrect email and/or password. Please try again.";
  }
  return error.message || "Could not sign in. Please try again.";
}

async function signIn() {
  showAuthMessage("");

  try {
    await auth.signInWithEmailAndPassword(
      authEmail.value.trim(),
      authPassword.value
    );
  } catch (error) {
    showAuthMessage(getAuthErrorMessage(error));
  }
}

async function signUp() {
  showAuthMessage("");
  if (!authForm.reportValidity()) return;

  try {
    const credential = await auth.createUserWithEmailAndPassword(
      authEmail.value.trim(),
      authPassword.value
    );
    await credential.user.updateProfile({
      displayName: `${authFirstName.value.trim()} ${authLastName.value.trim()}`.trim()
    });
    creatingAccount = false;
  } catch (error) {
    if (error.code === "auth/email-already-in-use") {
      authPassword.value = "";
      showAuthMessage(
        "This email already has an account. Switch to sign in and enter its password."
      );
      authPassword.focus();
      return;
    }

      showAuthMessage(error.message);
  }
}

function setCreatingAccount(enabled) {
  creatingAccount = enabled;
  authNameFields.classList.toggle("hidden", !enabled);
  authFirstName.required = enabled;
  authLastName.required = enabled;
  signInBtn.textContent = enabled ? "Create account" : "Sign in";
  authSwitchCopy.textContent = enabled ? "Already have an account?" : "Need an account?";
  signUpBtn.textContent = enabled ? "Sign in" : "Create account";
  authForm.querySelector("input[name='password']").autocomplete = enabled ? "new-password" : "current-password";
  showAuthMessage("");
}

function stopWatchingClaims() {
  if (claimsUnsubscribe) {
    claimsUnsubscribe();
    claimsUnsubscribe = null;
  }
  if (myClaimsUnsubscribe) {
    myClaimsUnsubscribe();
    myClaimsUnsubscribe = null;
  }
}

function watchClaims(wishlistId) {
  stopWatchingClaims();

  claimsUnsubscribe = wishlistsRef
    .doc(wishlistId)
    .collection("claims")
    .onSnapshot(
      (snapshot) => {
        if (viewModel.wishlist?.id !== wishlistId) return;

        const claims = {};
        snapshot.forEach((doc) => {
          claims[doc.id] = doc.data();
          if (currentUser && doc.data().claimedBy === currentUser.uid) {
            void migrateLegacyClaim(wishlistId, doc.id, doc.data());
          }
        });

        viewModel = { ...viewModel, claims };
        render();
      },
      (error) => {
        console.error("Could not listen for item claims:", error);
      }
    );

  if (currentUser) {
    myClaimsUnsubscribe = wishlistsRef
      .doc(wishlistId)
      .collection("claimOwners")
      .where("claimedBy", "==", currentUser.uid)
      .onSnapshot(
        (snapshot) => {
          if (viewModel.wishlist?.id !== wishlistId) return;

          const myClaims = {};
          snapshot.forEach((doc) => {
            myClaims[doc.id] = doc.data();
          });

          viewModel = { ...viewModel, myClaims };
          render();
        },
        (error) => {
          console.error("Could not listen for your claims:", error);
        }
      );
  }
}

async function migrateLegacyClaim(wishlistId, itemId, legacyClaim) {
  const claimRef = wishlistsRef.doc(wishlistId).collection("claims").doc(itemId);
  const claimOwnerRef = wishlistsRef.doc(wishlistId).collection("claimOwners").doc(itemId);
  const userId = currentUser?.uid;
  if (!userId || legacyClaim.claimedBy !== userId) return;

  try {
    await db.runTransaction(async (transaction) => {
      const claimDoc = await transaction.get(claimRef);
      const ownerDoc = await transaction.get(claimOwnerRef);
      if (!claimDoc.exists || ownerDoc.exists || claimDoc.data().claimedBy !== userId) return;

      transaction.set(claimOwnerRef, {
        itemId,
        claimedBy: userId,
        claimedAt: claimDoc.data().claimedAt || firebase.firestore.FieldValue.serverTimestamp()
      });
      transaction.update(claimRef, {
        itemId,
        claimedAt: claimDoc.data().claimedAt || firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  } catch (error) {
    console.error("Could not migrate your existing claim:", error);
  }
}

async function loadWishlistById(id, updateUrl = false) {
  stopWatchingClaims();

  try {
    const doc = await wishlistsRef.doc(id).get();

    if (!doc.exists) {
      viewModel = { wishlist: null, isOwner: false, claims: {}, myClaims: {} };
      render();
      return;
    }

    const wishlist = doc.data();
    const isOwner = Boolean(currentUser && wishlist.ownerUid === currentUser.uid);
    wishlist.items = wishlist.items || [];

    if (isOwner) {
      const availableItemIds = wishlist.items
        .filter((item) => !item.ownerStatus && !item.purchased)
        .map((item) => item.id);
      if (JSON.stringify(wishlist.availableItemIds || []) !== JSON.stringify(availableItemIds)) {
        await wishlistsRef.doc(id).update({ availableItemIds });
        wishlist.availableItemIds = availableItemIds;
      }
    }

    viewModel = {
      wishlist,
      isOwner,
      claims: {},
      myClaims: {}
    };

    if (currentUser) {
      sessionStorage.setItem(activeWishlistSessionKey, JSON.stringify({
        userUid: currentUser.uid,
        wishlistId: id
      }));
    }

    if (updateUrl) {
      const nextUrl = buildShareLink(id);
      if (nextUrl !== window.location.href) {
        window.history.pushState({}, "", nextUrl);
      }
    }

    render();
    watchClaims(id);
  } catch (error) {
    console.error("Could not load wishlist:", error);
    alert(`Could not load wishlist: ${error.message}`);
  }
}

async function loadMyWishlists() {
  myWishlists.replaceChildren();

  if (!currentUser) return;

  try {
    const snapshot = await wishlistsRef
      .where("ownerUid", "==", currentUser.uid)
      .get();

    if (snapshot.empty) {
      myWishlists.textContent = "No wishlists yet. Choose Create above to start your first.";
      return;
    }

    snapshot.forEach((doc) => {
      const wishlist = doc.data();
      const row = document.createElement("div");
      const button = document.createElement("button");
      const deleteButton = document.createElement("button");

      row.className = "wishlist-row";
      button.type = "button";
      button.className = "btn ghost wishlist-select";
      button.dataset.wishlistId = doc.id;
      button.setAttribute("aria-pressed", "false");
      button.textContent = wishlist.title || "Untitled wishlist";
      button.addEventListener("click", () => loadWishlistById(doc.id, true));

      deleteButton.type = "button";
      deleteButton.className = "btn ghost wishlist-delete";
      deleteButton.textContent = "Delete";
      deleteButton.setAttribute("aria-label", `Delete ${wishlist.title || "Untitled wishlist"}`);
      deleteButton.addEventListener("click", () => deleteWishlist(doc.id, wishlist.title || "Untitled wishlist"));

      row.append(button, deleteButton);
      myWishlists.appendChild(row);
    });
  } catch (error) {
    console.error("Could not load your wishlists:", error);
    myWishlists.textContent =
      `Could not load your wishlists: ${error.message}`;
  }
}

async function loadMyClaims() {
  myClaimsList.replaceChildren();

  if (!currentUser) return;

  const loadingMessage = document.createElement("p");
  loadingMessage.className = "note";
  loadingMessage.textContent = "Loading claims…";
  myClaimsList.appendChild(loadingMessage);

  try {
    const snapshot = await db.collectionGroup("claimOwners")
      .where("claimedBy", "==", currentUser.uid)
      .get();

    if (snapshot.empty) {
      myClaimsList.textContent = "You haven’t claimed any items yet.";
      return;
    }

    const records = snapshot.docs.map((doc) => ({
      itemId: doc.id,
      wishlistRef: doc.ref.parent.parent,
      claimedAt: doc.data().claimedAt
    })).filter((record) => record.wishlistRef);
    const wishlistRefs = new Map(records.map((record) => [record.wishlistRef.path, record.wishlistRef]));
    const wishlistSnapshots = await Promise.all(
      [...wishlistRefs.entries()].map(async ([path, ref]) => [path, await ref.get()])
    );
    const wishlistsByPath = new Map(wishlistSnapshots);
    const claims = records.map((record) => {
      const wishlistDoc = wishlistsByPath.get(record.wishlistRef.path);
      if (!wishlistDoc?.exists) return null;

      const wishlist = wishlistDoc.data();
      if (wishlist.ownerUid === currentUser.uid) return null;
      const item = (wishlist.items || []).find((entry) => entry.id === record.itemId);
      if (!item || item.ownerStatus || item.purchased) return null;

      return {
        item,
        itemId: record.itemId,
        wishlistId: wishlistDoc.id,
        wishlistTitle: wishlist.title || "Wishlist",
        ownerName: wishlist.ownerName || "Wishlist owner",
        claimedAt: record.claimedAt
      };
    }).filter(Boolean);

    claims.sort((a, b) => (b.claimedAt?.toMillis?.() || 0) - (a.claimedAt?.toMillis?.() || 0));
    myClaimsList.replaceChildren();

    if (!claims.length) {
      myClaimsList.textContent = "You haven’t claimed any items yet.";
      return;
    }

    claims.forEach((claim) => {
      const row = document.createElement("article");
      row.className = "my-claim-row";

      const details = document.createElement("div");
      details.className = "my-claim-details";
      const title = document.createElement("strong");
      title.textContent = claim.item.title || "Untitled item";
      const listLabel = document.createElement("span");
      listLabel.textContent = `${claim.wishlistTitle} · ${claim.ownerName}`;
      details.append(title, listLabel);

      const actions = document.createElement("div");
      actions.className = "my-claim-actions";
      const viewButton = document.createElement("button");
      viewButton.type = "button";
      viewButton.className = "btn quiet small";
      viewButton.textContent = "View list";
      viewButton.addEventListener("click", async () => {
        activateWishlistTab("my-wishlists");
        await loadWishlistById(claim.wishlistId, true);
      });
      const undoButton = document.createElement("button");
      undoButton.type = "button";
      undoButton.className = "btn quiet small";
      undoButton.textContent = "Undo";
      undoButton.setAttribute("aria-label", `Undo claim for ${claim.item.title || "item"}`);
      undoButton.addEventListener("click", () => undoClaim(claim.itemId, claim.wishlistId));
      actions.append(viewButton, undoButton);

      row.append(details, actions);
      myClaimsList.appendChild(row);
    });
  } catch (error) {
    console.error("Could not load your claims:", error);
    myClaimsList.textContent = `Could not load your claims: ${error.message || "Please try again."}`;
  }
}

async function deleteWishlist(id, title) {
  if (!currentUser || !confirm(`Delete “${title}” and all its items? This cannot be undone.`)) return;

  try {
    const wishlistRef = wishlistsRef.doc(id);
    const claims = await wishlistRef.collection("claims").get();

    for (let offset = 0; offset < claims.docs.length; offset += 240) {
      const batch = db.batch();
      claims.docs.slice(offset, offset + 240).forEach((doc) => {
        batch.delete(doc.ref);
        batch.delete(wishlistRef.collection("claimOwners").doc(doc.id));
      });
      await batch.commit();
    }

    await wishlistRef.delete();
    if (viewModel.wishlist?.id === id) {
      stopWatchingClaims();
      sessionStorage.removeItem(activeWishlistSessionKey);
      clearWishlistIdFromUrl();
      viewModel = { wishlist: null, isOwner: false, claims: {}, myClaims: {} };
      render();
    }
    await loadMyWishlists();
  } catch (error) {
    console.error("Could not delete wishlist:", error);
    alert(`Could not delete wishlist: ${error.message}`);
  }
}

function render() {
  const { wishlist, isOwner, claims, myClaims = {} } = viewModel;

  myWishlists.querySelectorAll(".wishlist-select").forEach((button) => {
    const selected = button.dataset.wishlistId === wishlist?.id;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  if (!wishlist) {
    wishlistShell.classList.add("hidden");
    itemsList.replaceChildren();
    itemsEmpty.classList.add("hidden");
    ownerItemHelp.classList.add("hidden");
    addItemForm.classList.add("hidden");
    noWishlistMessage.classList.toggle("hidden", !getWishlistIdFromUrl());
    return;
  }

  noWishlistMessage.classList.add("hidden");
  wishlistShell.classList.remove("hidden");

  wishlistOwnerLabel.textContent = `${wishlist.ownerName}'s wishlist`;
  wishlistTitleLabel.textContent = wishlist.title || "Wishlist";
  shareInput.value = buildShareLink(wishlist.id);
  addItemForm.classList.toggle("hidden", !isOwner);
  ownerItemHelp.classList.toggle("hidden", !isOwner);

  itemsList.replaceChildren();
  itemsEmpty.classList.toggle("hidden", wishlist.items.length > 0);
  if (!wishlist.items.length) {
    itemsEmptyTitle.textContent = isOwner ? "Your list is ready for ideas" : "Nothing on this list yet";
    itemsEmptyCopy.textContent = isOwner
      ? "Add the first one using the form above."
      : "Check back later for gift ideas.";
  }

  const isOffList = (item) => Boolean(claims[item.id] || item.purchased || item.ownerStatus);
  const activeItems = wishlist.items.filter((item) => !isOffList(item));
  const offListItems = wishlist.items.filter(isOffList);
  const orderedItems = [...activeItems, ...offListItems];

  if (activeItems.length) {
    const sectionHeading = document.createElement("li");
    sectionHeading.className = "items-section-heading active-section-heading";
    const heading = document.createElement("h3");
    heading.textContent = `Available · ${activeItems.length}`;
    sectionHeading.appendChild(heading);
    itemsList.appendChild(sectionHeading);
  }

  orderedItems.forEach((item, index) => {
    if (index === activeItems.length && offListItems.length) {
      const sectionHeading = document.createElement("li");
      sectionHeading.className = "items-section-heading";
      const heading = document.createElement("h3");
      heading.textContent = `No longer needed · ${offListItems.length}`;
      sectionHeading.appendChild(heading);
      itemsList.appendChild(sectionHeading);
    }

    const visitorClaim = Boolean(claims[item.id]);
    const ownerMarkedOffList = Boolean(item.ownerStatus || item.purchased);
    const offList = visitorClaim || ownerMarkedOffList;
    const li = document.createElement("li");

    li.className = `item-card${offList ? " off-list" : ""}`;

    const main = document.createElement("div");
    main.className = "item-main";

    const titleRow = document.createElement("div");
    titleRow.className = "item-title-row";

    const title = document.createElement("p");
    title.className = "item-title";
    title.textContent = item.title || "Untitled item";
    titleRow.appendChild(title);

    if (item.price) {
      const price = document.createElement("span");
      price.className = "item-price";
      const priceText = String(item.price).trim();
      price.textContent = priceText.startsWith("$") ? priceText : `$${priceText}`;
      titleRow.appendChild(price);
    }

    if (offList) {
      const status = document.createElement("span");
      status.className = "item-status-pill";
      status.textContent = "No longer needed";
      titleRow.appendChild(status);
    }

    if (item.description) {
      const description = document.createElement("p");
      description.className = "item-description";
      description.textContent = item.description;
      main.appendChild(description);
    }

    const meta = document.createElement("div");
    meta.className = "item-meta";

    if (item.link) {
      const link = document.createElement("a");
      link.className = "item-link";
      link.href = item.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View link";
      meta.appendChild(link);
    }

    if (!isOwner && !offList) {
      const status = document.createElement("span");
      status.className = "item-status-pill";
      status.textContent = "Available";
      meta.appendChild(status);
    }

    main.prepend(titleRow);
    main.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    if (isOwner) {
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "btn quiet small";
      editButton.textContent = "Edit";
      editButton.addEventListener("click", () => showItemEditor(li, item));
      actions.appendChild(editButton);

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "btn quiet-danger small";
      removeButton.textContent = "Remove";
      removeButton.addEventListener("click", () => handleDeleteItem(item.id));
      actions.appendChild(removeButton);

      const statusControls = document.createElement("div");
      statusControls.className = "item-owner-controls";

      if (item.ownerStatus || item.purchased) {
        const availableButton = document.createElement("button");
        availableButton.type = "button";
        availableButton.className = "btn quiet small";
        availableButton.textContent = "Make available";
        availableButton.addEventListener("click", () => handleOwnerItemStatus(item.id, null));
        statusControls.appendChild(availableButton);
      } else {
        const statusButton = document.createElement("button");
        statusButton.type = "button";
        statusButton.className = "btn quiet small";
        statusButton.textContent = "Mark no longer needed";
        statusButton.addEventListener("click", () => handleOwnerItemStatus(item.id, "not-needed"));
        statusControls.appendChild(statusButton);
      }
      actions.appendChild(statusControls);

    } else if (offList) {
      if (!ownerMarkedOffList && currentUser && myClaims[item.id]) {
        const undoButton = document.createElement("button");
        undoButton.type = "button";
        undoButton.className = "btn quiet small";
        undoButton.textContent = "Undo claim";
        undoButton.addEventListener("click", () => undoClaim(item.id));
        actions.appendChild(undoButton);
      }
    } else {
      const claimButton = document.createElement("button");
      claimButton.type = "button";
      claimButton.className = "btn primary small";
      claimButton.textContent = "Purchase this";
      claimButton.addEventListener("click", () => claimItem(item.id));
      actions.appendChild(claimButton);
    }

    li.append(main, actions);
    itemsList.appendChild(li);
  });

}

async function handleOwnerItemStatus(itemId, ownerStatus) {
  if (!viewModel.isOwner || !viewModel.wishlist) return;

  const wishlist = viewModel.wishlist;
  const item = wishlist.items.find((entry) => entry.id === itemId);
  if (!item) return;
  const availableItemIds = new Set(wishlist.availableItemIds || []);
  if (ownerStatus) availableItemIds.delete(itemId);
  else availableItemIds.add(itemId);
  const updatedWishlist = {
    ...wishlist,
    availableItemIds: [...availableItemIds],
    items: wishlist.items.map((item) => {
      if (item.id !== itemId) return item;
      const updatedItem = { ...item };
      if (ownerStatus) updatedItem.ownerStatus = ownerStatus;
      else {
        delete updatedItem.ownerStatus;
        delete updatedItem.purchased;
      }
      return updatedItem;
    })
  };

  try {
    const wishlistRef = wishlistsRef.doc(wishlist.id);
    const batch = db.batch();
    batch.set(wishlistRef, updatedWishlist);

    if (!ownerStatus) {
      const claimRef = wishlistRef.collection("claims").doc(itemId);
      const claimOwnerRef = wishlistRef.collection("claimOwners").doc(itemId);
      batch.delete(claimRef);
      batch.delete(claimOwnerRef);
    }

    await batch.commit();
    await loadWishlistById(wishlist.id);
  } catch (error) {
    console.error("Could not update item status:", error);
    alert(`Could not update item status: ${error.message}`);
  }
}

function showItemEditor(itemCard, item) {
  if (itemCard.querySelector(".item-edit-form")) return;

  const form = document.createElement("form");
  form.className = "item-edit-form";
  form.dataset.itemId = item.id;

  const addField = (labelText, name, type, value = "") => {
    const group = document.createElement("div");
    group.className = `field-group compact${name === "description" ? " description-field" : ""}`;
    const label = document.createElement("label");
    label.textContent = labelText;
    const input = type === "textarea"
      ? document.createElement("textarea")
      : document.createElement("input");
    input.name = name;
    if (type !== "textarea") input.type = type;
    input.value = name === "price"
      ? String(value).replace(/\$/g, "").trim()
      : value;
    if (name === "price") {
      input.inputMode = "decimal";
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\$/g, "");
      });
    }
    if (name === "title") input.required = true;
    if (name === "price") {
      const moneyInput = document.createElement("div");
      moneyInput.className = "money-input";
      const currency = document.createElement("span");
      currency.textContent = "$";
      currency.setAttribute("aria-hidden", "true");
      moneyInput.append(currency, input);
      group.append(label, moneyInput);
    } else {
      group.append(label, input);
    }
    form.appendChild(group);
  };

  addField("Item", "title", "text", item.title || "");
  addField("Price", "price", "text", item.price || "");
  addField("Store link", "link", "url", item.link || "");
  addField("Description", "description", "textarea", item.description || "");

  const actions = document.createElement("div");
  actions.className = "item-edit-actions";
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "btn primary small";
  save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "btn ghost small";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => form.remove());
  actions.append(save, cancel);
  form.appendChild(actions);
  form.addEventListener("submit", handleEditItem);
  itemCard.appendChild(form);
}

async function handleEditItem(event) {
  event.preventDefault();
  if (!viewModel.isOwner || !viewModel.wishlist) return;

  const form = event.currentTarget;
  const itemId = form.dataset.itemId;
  const data = new FormData(form);
  const oldItem = viewModel.wishlist.items.find((entry) => entry.id === itemId);
  if (!oldItem) return;

  const saveButton = form.querySelector('button[type="submit"]');
  saveButton.disabled = true;
  saveButton.textContent = "Saving…";

  try {
    const updatedItem = {
      ...oldItem,
      title: String(data.get("title") || "").trim(),
      price: String(data.get("price") || "").trim(),
      link: String(data.get("link") || "").trim(),
      description: String(data.get("description") || "").trim()
    };
    const updatedWishlist = {
      ...viewModel.wishlist,
      items: viewModel.wishlist.items.map((entry) =>
        entry.id === itemId ? updatedItem : entry
      )
    };
    await wishlistsRef.doc(updatedWishlist.id).set(updatedWishlist);
    await loadWishlistById(updatedWishlist.id);
  } catch (error) {
    alert(`Could not update item: ${error.message}`);
    saveButton.disabled = false;
    saveButton.textContent = "Save";
  }
}

async function handleCreateOwner(event) {
  event.preventDefault();

  if (!currentUser) {
    alert("Sign in before creating a wishlist.");
    return;
  }

  const formData = new FormData(ownerForm);
  const ownerName = String(formData.get("ownerName") || "").trim();
  const title = String(formData.get("wishlistTitle") || "").trim();

  if (!ownerName || !title) return;

  const id = createId();
  const wishlist = {
    id,
    ownerUid: currentUser.uid,
    ownerName,
    title,
    items: [],
    availableItemIds: [],
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    await wishlistsRef.doc(id).set(wishlist);
    window.history.pushState({}, "", buildShareLink(id));
    await loadMyWishlists();
    await loadWishlistById(id);
    ownerForm.reset();
    activateWishlistTab("my-wishlists");
  } catch (error) {
    console.error("Could not create wishlist:", error);
    alert(`Could not create wishlist: ${error.message}`);
  }
}

async function handleAddItem(event) {
  event.preventDefault();

  if (!viewModel.isOwner || !viewModel.wishlist) return;

  const data = new FormData(addItemForm);
  const itemId = createId();
  const addButton = addItemForm.querySelector('button[type="submit"]');
  addItemMessage.textContent = "";
  addButton.disabled = true;
  addButton.textContent = "Saving…";

  try {
    const item = {
      id: itemId,
      title: String(data.get("title") || "").trim(),
      price: String(data.get("price") || "").trim(),
      link: String(data.get("link") || "").trim(),
      description: String(data.get("description") || "").trim()
    };
    if (!item.title) return;

    const next = {
      ...viewModel.wishlist,
      items: [...viewModel.wishlist.items, item],
      availableItemIds: [...new Set([...(viewModel.wishlist.availableItemIds || []), itemId])]
    };
    await wishlistsRef.doc(next.id).set(next);
    addItemForm.reset();
    viewModel = { ...viewModel, wishlist: next, isOwner: true };
    render();
    addItemMessage.textContent = "Item added to your wishlist.";
    void loadWishlistById(next.id);
  } catch (error) {
    console.error("Could not add item:", error);
    addItemMessage.textContent = `Could not add item: ${error.message}`;
  } finally {
    addButton.disabled = false;
    addButton.textContent = "Add item";
  }
}

async function handleDeleteItem(itemId) {
  if (!viewModel.isOwner || !viewModel.wishlist) return;
  if (!confirm("Remove this item from the wishlist?")) return;

  const id = viewModel.wishlist.id;
  const next = {
    ...viewModel.wishlist,
    items: viewModel.wishlist.items.filter((item) => item.id !== itemId),
    availableItemIds: (viewModel.wishlist.availableItemIds || []).filter((id) => id !== itemId)
  };

  try {
    await wishlistsRef.doc(id).set(next);

    const claimRef = wishlistsRef
      .doc(id)
      .collection("claims")
      .doc(itemId);
    const claimOwnerRef = wishlistsRef
      .doc(id)
      .collection("claimOwners")
      .doc(itemId);

    const claimDoc = await claimRef.get();
    if (claimDoc.exists) {
      const batch = db.batch();
      batch.delete(claimRef);
      batch.delete(claimOwnerRef);
      await batch.commit();
    }

    await loadWishlistById(id);
  } catch (error) {
    console.error("Could not remove item:", error);
    alert(`Could not remove item: ${error.message}`);
  }
}

async function undoClaim(itemId, wishlistId = viewModel.wishlist?.id) {
  if (!currentUser || !wishlistId) return;

  const claimRef = wishlistsRef
    .doc(wishlistId)
    .collection("claims")
    .doc(itemId);
  const claimOwnerRef = wishlistsRef
    .doc(wishlistId)
    .collection("claimOwners")
    .doc(itemId);

  try {
    const claimDoc = await claimOwnerRef.get();

    if (!claimDoc.exists || claimDoc.data().claimedBy !== currentUser.uid) {
      alert("Only the person who claimed this item can undo the claim.");
      return;
    }

    const batch = db.batch();
    batch.delete(claimRef);
    batch.delete(claimOwnerRef);
    await batch.commit();
    await loadMyClaims();
  } catch (error) {
    console.error("Could not undo claim:", error);
    alert(`Could not undo claim: ${error.message}`);
  }
}
async function claimItem(itemId) {
  if (!currentUser) {
    alert("Sign in to claim an item.");
    return;
  }

  const wishlistId = viewModel.wishlist.id;
  const claimRef = wishlistsRef
    .doc(wishlistId)
    .collection("claims")
    .doc(itemId);
  const claimOwnerRef = wishlistsRef
    .doc(wishlistId)
    .collection("claimOwners")
    .doc(itemId);
  const wishlistRef = wishlistsRef.doc(wishlistId);

  try {
    await db.runTransaction(async (transaction) => {
      const claimDoc = await transaction.get(claimRef);
      const wishlistDoc = await transaction.get(wishlistRef);

      if (claimDoc.exists) {
        throw new Error("Someone has already claimed this item.");
      }

      const item = (wishlistDoc.data()?.items || []).find((entry) => entry.id === itemId);
      if (!item || item.ownerStatus || item.purchased || !(wishlistDoc.data()?.availableItemIds || []).includes(itemId)) {
        throw new Error("This item is no longer available.");
      }

      transaction.set(claimRef, {
        itemId,
        claimedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      transaction.set(claimOwnerRef, {
        itemId,
        claimedBy: currentUser.uid,
        claimedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    if (!document.getElementById("panel-my-claims").hidden) await loadMyClaims();
  } catch (error) {
    console.error("Could not claim item:", error);
    alert(`Could not claim item: ${error.message}`);
  }
}

async function handleOpenLink(event) {
  event.preventDefault();

  const raw = new FormData(openLinkForm).get("openLink");

  try {
    const url = new URL(String(raw));
    const id = url.searchParams.get("w");

    if (!id) {
      throw new Error("The link must include a wishlist ID.");
    }

    await loadWishlistById(id, true);
  } catch (error) {
    alert(error.message || "Enter a valid full wishlist link.");
  }
}

async function handleCopyLink() {
  if (!shareInput.value) return;

  try {
    await navigator.clipboard.writeText(shareInput.value);
    copyLinkBtn.textContent = "Copied";
    setTimeout(() => {
      copyLinkBtn.textContent = "Copy";
    }, 1500);
  } catch {
    shareInput.select();
    document.execCommand("copy");
  }
}

signInBtn.addEventListener("click", (event) => {
  event.preventDefault();
  if (creatingAccount) signUp();
  else signIn();
});

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (creatingAccount) signUp();
  else signIn();
});

signUpBtn.addEventListener("click", () => setCreatingAccount(!creatingAccount));
profileButton.addEventListener("click", () => {
  const isOpen = profileMenu.classList.toggle("hidden") === false;
  profileButton.setAttribute("aria-expanded", String(isOpen));
});
accountButton.addEventListener("click", () => {
  profileMenu.classList.add("hidden");
  profileButton.setAttribute("aria-expanded", "false");
  wishlistManagement.classList.add("hidden");
  openLinkForm.classList.add("hidden");
  signedInView.classList.add("account-mode");
  accountView.classList.remove("hidden");
  accountMessage.textContent = "";
});
document.getElementById("back-to-wishlists-btn").addEventListener("click", () => {
  accountView.classList.add("hidden");
  signedInView.classList.remove("account-mode");
  wishlistManagement.classList.remove("hidden");
  openLinkForm.classList.remove("hidden");
});
menuSignOutButton.addEventListener("click", () => auth.signOut());
changePasswordButton.addEventListener("click", async () => {
  if (!currentUser?.email) return;
  try {
    await auth.sendPasswordResetEmail(currentUser.email);
    accountMessage.textContent = `Password reset instructions sent to ${currentUser.email}.`;
  } catch (error) {
    accountMessage.textContent = error.message;
  }
});
accountForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  accountMessage.textContent = "";
  try {
    const firstName = accountFirstName.value.trim();
    const lastName = accountLastName.value.trim();
    const email = accountEmail.value.trim();
    await currentUser.updateProfile({ displayName: `${firstName} ${lastName}`.trim() });
    if (email !== currentUser.email) await currentUser.updateEmail(email);
    if (accountPassword.value) await currentUser.updatePassword(accountPassword.value);
    accountPassword.value = "";
    accountMessage.textContent = "Account details saved.";
  } catch (error) {
    accountMessage.textContent = error.code === "auth/requires-recent-login"
      ? "For security, sign in again before changing your email or password."
      : error.message;
  }
});
ownerForm.addEventListener("submit", handleCreateOwner);
openLinkForm.addEventListener("submit", handleOpenLink);
addItemForm.addEventListener("submit", handleAddItem);
copyLinkBtn.addEventListener("click", handleCopyLink);

window.addEventListener("popstate", () => {
  const id = getWishlistIdFromUrl();
  if (id) {
    loadWishlistById(id);
    return;
  }

  stopWatchingClaims();
  sessionStorage.removeItem(activeWishlistSessionKey);
  viewModel = { wishlist: null, isOwner: false, claims: {} };
  render();
});

auth.onAuthStateChanged(async (user) => {
  const currentWishlistId = getWishlistIdFromUrl();
  let activeWishlistSession = null;
  try {
    activeWishlistSession = JSON.parse(sessionStorage.getItem(activeWishlistSessionKey) || "null");
  } catch {
    sessionStorage.removeItem(activeWishlistSessionKey);
  }

  const accountChangedOnSameList = Boolean(
    currentWishlistId && activeWishlistSession?.wishlistId === currentWishlistId &&
    activeWishlistSession.userUid !== user?.uid
  );
  if (accountChangedOnSameList) {
    clearWishlistIdFromUrl();
    stopWatchingClaims();
    viewModel = { wishlist: null, isOwner: false, claims: {}, myClaims: {} };
  }
  if (!user || accountChangedOnSameList) {
    sessionStorage.removeItem(activeWishlistSessionKey);
  }

  currentUser = user;
  signedOutView.classList.toggle("hidden", Boolean(user));
  signedInView.classList.toggle("hidden", !user);
  profileMenuWrap.classList.toggle("hidden", !user);
  accountEmail.value = user?.email || "";
  const nameParts = (user?.displayName || "").split(/\s+/).filter(Boolean);
  accountFirstName.value = nameParts.shift() || "";
  accountLastName.value = nameParts.join(" ");
  if (!user) {
    signedInView.classList.remove("account-mode");
    accountView.classList.add("hidden");
    wishlistManagement.classList.remove("hidden");
    openLinkForm.classList.remove("hidden");
    profileMenu.classList.add("hidden");
  }

  await loadMyWishlists();

  const id = getWishlistIdFromUrl();

  if (id) {
    await loadWishlistById(id);
  } else {
    stopWatchingClaims();
    viewModel = { wishlist: null, isOwner: false, claims: {} };
    render();
  }
});
