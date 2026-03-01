import PDFMerger from 'pdf-merger-js';

var merger = new PDFMerger();


// export  const mergepdf=async(p1,p2)=>{
//         await merger.add(p1); //merge all page,parameter is the path to file and filename.
//         await merger.add(p2); //merge only page 2
//        let d=new Date().getTime()
//         await merger.save(`public/${d}.pdf`); //save under given name and reset the internal document 
//         return d
// }       
export const mergepdf = async (files) => {

    const merger = new PDFMerger();   // create fresh merger each time
        //console.log(files)
    for (let file of files) {
        await merger.add(file);
    }

    let d = new Date().getTime();

    await merger.save(`public/${d}.pdf`);

    return d;
};
