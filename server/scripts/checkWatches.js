require("dotenv").config();

const mongoose = require("mongoose");
const Watch = require("../models/Watch");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  try {
    const total = await Watch.countDocuments();

    console.log(`\nTotal watches: ${total}\n`);

    const results = await Watch.aggregate([
      {
        $group: {
          _id: {
            brand: { $toLower: "$brand" },
            model: "$model",
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.brand": 1,
          count: -1,
        },
      },
    ]);

    console.table(
      results.map((item) => ({
        Brand: item._id.brand,
        Model: item._id.model,
        Watches: item.count,
      })),
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
