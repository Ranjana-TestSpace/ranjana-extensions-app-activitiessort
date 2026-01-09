// activities.js

const PER_PAGE = 100;

export async function fetchActivities(spaceId, token) {
  let page = 1;
  let hasMore = true;
  let allActivities = [];

  while (hasMore) {
    const response = await fetch(
      `https://mapi.storyblok.com/v1/spaces/${spaceId}/activities?page=${page}&per_page=${PER_PAGE}`,
      {
        headers: {
          Authorization: token
        }
      }
    );

    const data = await response.json();
    const activities = data?.activities || [];

    allActivities.push(...activities);

    if (activities.length < PER_PAGE) {
      hasMore = false;
    } else {
      page++;
    }
  }

  return allActivities;
}