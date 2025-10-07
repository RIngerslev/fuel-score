import Image from 'next/image';
import Link from 'next/link';
import profileIcon from '../../../public/profileIcon.svg';

const TopNavBar = () => {
    const user = null;

    return (
        <header className="fixed h-[85px] top-0 left-0 right-0 flex justify-between items-center p-4 px-10 bg-primary2 shadow border-b-2 border-gray-200">
            <div className="logo">
                <button className='clickEffect'>
                    <Link href="/" className='text-2xl font-semibold text-primary2 bg-white px-2 py-1 rounded'>
                        FuelScore
                    </Link>
                </button>
            </div>

                <div>
                    <button className="text-2xl font-semibold text-white clickEffect">
                        <Link href="/profile">
                            <Image src={profileIcon} alt="Profile Icon" width={30} height={30} />
                        </Link>
                    </button>
                </div>

        </header>
    );
};

export default TopNavBar;